"""Shipping against a local http.server stub of the control plane ingestion API."""
import json
import os
import shutil
import socket
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer

from aal_collector import __version__
from aal_collector.ship import AuthError, ShipError, Shipper
from aal_collector.spool import Spool
from helpers import config_for, valid_envelope

TOKEN = "aal_demo_nordwind_7f3c9a1e5b2d4f60"


class StubControlPlane:
    """Records requests; behaviour per request is driven by a queue of status codes."""

    def __init__(self):
        self.requests = []
        self.script = []  # status codes to return for the next ingest calls (then 200)
        self.reject_ids = set()
        stub = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *args):
                pass

            def do_POST(self):
                length = int(self.headers.get("Content-Length") or 0)
                body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
                stub.requests.append({"path": self.path, "headers": dict(self.headers), "body": body})
                if self.path == "/api/v1/reconcile":
                    return self.reply(200, {"runs": 3, "exceptions": {"approval_bypass": 1}})
                status = stub.script.pop(0) if stub.script else 200
                if status != 200:
                    return self.reply(status, {"error": "scripted %d" % status})
                ids = [e["event_id"] for e in body["events"]]
                rejected = [{"event_id": i, "errors": ["bad thing"]} for i in ids if i in stub.reject_ids]
                self.reply(200, {"batch_id": body["batch_id"], "accepted": len(ids) - len(rejected),
                                 "duplicates": 0, "rejected": rejected})

            def reply(self, status, obj):
                data = json.dumps(obj).encode("utf-8")
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

        self.server = HTTPServer(("127.0.0.1", 0), Handler)
        self.url = "http://127.0.0.1:%d" % self.server.server_address[1]
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()

    def ingest_requests(self):
        return [r for r in self.requests if r["path"] == "/api/v1/ingest"]

    def close(self):
        self.server.shutdown()
        self.server.server_close()


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


class ShipTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="aal-ship-")
        self.stub = StubControlPlane()
        self.sleeps = []

    def tearDown(self):
        self.stub.close()
        shutil.rmtree(self.tmp, ignore_errors=True)

    def make(self, n, endpoint=None, token=TOKEN):
        cp = {"endpoint": endpoint or self.stub.url, "token": token, "batch_size": 500, "timeout_s": 5}
        config = config_for(self.tmp, control_plane=cp, spool_path="spool/outbox.db")
        spool = Spool(config.spool_path)
        inserted, ignored = spool.add(valid_envelope(i) for i in range(n))
        self.assertEqual((inserted, ignored), (n, 0))
        shipper = Shipper(config, spool, sleep=self.sleeps.append)
        return config, spool, shipper

    def test_headers_batching_retry_and_reconcile(self):
        config, spool, shipper = self.make(1200)
        self.stub.script = [503, 503]
        report = shipper.ship()
        self.assertEqual(self.sleeps, [0.5, 1.0])
        ingest = self.stub.ingest_requests()
        self.assertEqual(len(ingest), 5)  # 2 failed attempts + 3 batches
        self.assertEqual([len(r["body"]["events"]) for r in ingest[2:]], [500, 500, 200])
        self.assertEqual(report["batches"], 3)
        self.assertEqual(report["accepted"], 1200)
        # retried batch carries the same batch id / idempotency key
        self.assertEqual(ingest[0]["body"]["batch_id"], ingest[2]["body"]["batch_id"])
        for r in ingest:
            h = {k.lower(): v for k, v in r["headers"].items()}
            self.assertEqual(h["authorization"], "Bearer " + TOKEN)
            self.assertEqual(h["content-type"], "application/json")
            self.assertEqual(h["user-agent"], "aal-collector/" + __version__)
            self.assertEqual(h["idempotency-key"], r["body"]["batch_id"])
            self.assertRegex(r["body"]["batch_id"], r"^bat_[a-f0-9]{32}$")
            self.assertEqual(r["body"]["collector_id"], config.collector_id)
            self.assertEqual(r["body"]["schema_version"], "1.0")
            self.assertTrue(r["body"]["sent_at"].endswith("Z"))
        self.assertEqual(spool.counts(), {"pending": 0, "sent": 1200, "rejected": 0})
        result = shipper.reconcile()
        self.assertEqual(result["runs"], 3)
        rec = [r for r in self.stub.requests if r["path"] == "/api/v1/reconcile"]
        self.assertEqual(len(rec), 1)
        self.assertEqual(rec[0]["body"], {})
        self.assertEqual(rec[0]["headers"].get("Authorization"), "Bearer " + TOKEN)
        # idempotent re-spool: nothing new, nothing re-sent
        self.assertEqual(spool.add(valid_envelope(i) for i in range(1200)), (0, 1200))
        self.assertEqual(shipper.ship()["batches"], 0)

    def test_per_event_rejections(self):
        _, spool, shipper = self.make(10)
        bad = valid_envelope(3)["event_id"]
        self.stub.reject_ids = {bad}
        report = shipper.ship()
        self.assertEqual(report["rejected"], 1)
        self.assertEqual(spool.counts(), {"pending": 0, "sent": 9, "rejected": 1})
        self.assertIn("bad thing", spool.rejected_sample()[0][1])

    def test_422_marks_batch_rejected_and_continues(self):
        config, spool, shipper = self.make(700)
        self.stub.script = [422]
        report = shipper.ship()
        self.assertEqual(spool.counts(), {"pending": 0, "sent": 200, "rejected": 500})
        self.assertEqual(report["rejected"], 500)

    def test_401_aborts(self):
        _, spool, shipper = self.make(5)
        self.stub.script = [401]
        with self.assertRaises(AuthError) as ctx:
            shipper.ship()
        self.assertIn("token", str(ctx.exception))
        self.assertEqual(spool.counts()["pending"], 5)

    def test_unreachable_control_plane_leaves_events_pending(self):
        endpoint = "http://127.0.0.1:%d" % free_port()
        _, spool, shipper = self.make(5, endpoint=endpoint)
        with self.assertRaises(ShipError) as ctx:
            shipper.ship()
        self.assertEqual(self.sleeps, [0.5, 1.0, 2.0, 4.0, 8.0])
        self.assertIn("Is the control plane running at %s" % endpoint, str(ctx.exception))
        self.assertEqual(spool.counts()["pending"], 5)
        self.assertIsNotNone(spool.last_error())
        self.assertIsNone(shipper.reconcile())  # warning only


if __name__ == "__main__":
    unittest.main()
