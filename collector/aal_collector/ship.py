"""Ship spooled events to the control plane (ingestion protocol v1).

POST {endpoint}/api/v1/ingest   (Bearer token, Idempotency-Key = batch_id, <= 500 events per batch)
  200       -> accepted + duplicates marked sent, rejected[] marked rejected with their errors
  401/403   -> abort (token problem)
  400/413/422 -> whole batch marked rejected with the response body, continue with next batch
  5xx / connection errors -> retry 5x with backoff 0.5, 1, 2, 4, 8 s, then stop (events stay pending)
POST {endpoint}/api/v1/reconcile with {} after all batches; failure is only a warning.
"""
from __future__ import annotations

import hashlib
import json
import socket
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from typing import Any, Callable, Dict, List, Optional, Tuple

from . import SCHEMA_VERSION, __version__

BACKOFF = (0.5, 1.0, 2.0, 4.0, 8.0)


class ShipError(Exception):
    exit_code = 3


class AuthError(ShipError):
    exit_code = 4


class Transient(Exception):
    pass


def _iso_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"


def batch_id_for(event_ids: List[str]) -> str:
    """Deterministic per batch content, so a retried batch carries the same Idempotency-Key."""
    return "bat_" + hashlib.sha256("\n".join(event_ids).encode("utf-8")).hexdigest()[:32]


def http_post(url: str, body: bytes, headers: Dict[str, str], timeout: float) -> Tuple[int, str]:
    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as exc:
        try:
            text = exc.read().decode("utf-8", errors="replace")
        except Exception:  # noqa: BLE001
            text = ""
        return exc.code, text
    except (urllib.error.URLError, ConnectionError, socket.timeout, TimeoutError, OSError) as exc:
        reason = getattr(exc, "reason", exc)
        raise Transient(str(reason))


class Shipper:
    def __init__(self, config, spool, write: Callable[[str], Any] = None, sleep: Callable[[float], Any] = time.sleep,
                 post: Callable = http_post):
        self.config = config
        self.spool = spool
        self.write = write or (lambda s: None)
        self.sleep = sleep
        self.post = post
        cp = config.control_plane
        self.endpoint = cp["endpoint"]
        self.batch_size = cp["batch_size"]
        self.timeout = cp["timeout_s"]
        self.token = config.token

    def headers(self, batch_id: Optional[str] = None) -> Dict[str, str]:
        h = {"Authorization": "Bearer %s" % self.token, "Content-Type": "application/json",
             "User-Agent": "aal-collector/%s" % __version__, "Accept": "application/json"}
        if batch_id:
            h["Idempotency-Key"] = batch_id
        return h

    def _send(self, url: str, body: bytes, batch_id: Optional[str]) -> Tuple[int, str]:
        last = ""
        for attempt in range(len(BACKOFF) + 1):
            try:
                status, text = self.post(url, body, self.headers(batch_id), self.timeout)
                if status < 500:
                    return status, text
                last = "HTTP %d: %s" % (status, text[:300])
            except Transient as exc:
                last = "connection error: %s" % exc
            if attempt < len(BACKOFF):
                delay = BACKOFF[attempt]
                self.write("  ! %s - retry %d/%d in %.1fs\n" % (last, attempt + 1, len(BACKOFF), delay))
                self.sleep(delay)
        raise Transient(last)

    def ship(self) -> Dict[str, int]:
        if not self.token:
            raise AuthError("no collector token: set AAL_COLLECTOR_TOKEN or control_plane.token in the config")
        report = {"batches": 0, "events": 0, "accepted": 0, "duplicates": 0, "rejected": 0}
        url = self.endpoint + "/api/v1/ingest"
        while True:
            rows = self.spool.pending(self.batch_size)
            if not rows:
                break
            ids = [r[0] for r in rows]
            bid = batch_id_for(ids)
            head = json.dumps({"batch_id": bid, "collector_id": self.config.collector_id,
                               "schema_version": SCHEMA_VERSION, "sent_at": _iso_now()},
                              separators=(",", ":"))
            body = (head[:-1] + ',"events":[' + ",".join(r[1] for r in rows) + "]}").encode("utf-8")
            try:
                status, text = self._send(url, body, bid)
            except Transient as exc:
                self.spool.mark_failed_attempt(ids, str(exc))
                self.spool.log(self.endpoint, "unreachable", str(exc))
                raise ShipError("could not deliver batch %s after %d retries (%s). Is the control plane running at %s?"
                                % (bid, len(BACKOFF), exc, self.endpoint))
            report["batches"] += 1
            report["events"] += len(ids)
            if status in (401, 403):
                self.spool.log(self.endpoint, "auth", "HTTP %d %s" % (status, text[:500]))
                raise AuthError("control plane refused the collector token (HTTP %d). Check AAL_COLLECTOR_TOKEN / "
                                "control_plane.token for tenant %s." % (status, self.config.tenant_id))
            if status in (400, 413, 422):
                err = "HTTP %d: %s" % (status, text[:2000])
                self.spool.mark_rejected([(i, err) for i in ids])
                self.spool.log(self.endpoint, "batch_rejected", err)
                report["rejected"] += len(ids)
                self.write("  x batch %s (%d events) rejected: %s\n" % (bid, len(ids), err[:200]))
                continue
            if 200 <= status < 300:
                try:
                    resp = json.loads(text) if text.strip() else {}
                except ValueError:
                    resp = {}
                rejected = {}
                for item in resp.get("rejected") or []:
                    if isinstance(item, dict) and item.get("event_id"):
                        errs = item.get("errors") or []
                        rejected[item["event_id"]] = "; ".join(str(e) for e in errs) or "rejected"
                rej = [(i, rejected[i]) for i in ids if i in rejected]
                if rej:
                    self.spool.mark_rejected(rej)
                self.spool.mark_sent([i for i in ids if i not in rejected])
                accepted = int(resp.get("accepted", len(ids) - len(rej)) or 0)
                duplicates = int(resp.get("duplicates", 0) or 0)
                report["accepted"] += accepted
                report["duplicates"] += duplicates
                report["rejected"] += len(rej)
                self.spool.log(self.endpoint, "ok", "batch %s: accepted=%d duplicates=%d rejected=%d"
                               % (bid, accepted, duplicates, len(rej)))
                self.write("  + batch %s: %d events -> accepted %d, duplicates %d, rejected %d\n"
                           % (bid, len(ids), accepted, duplicates, len(rej)))
                continue
            self.spool.log(self.endpoint, "http_%d" % status, text[:500])
            raise ShipError("unexpected HTTP %d from %s: %s" % (status, url, text[:300]))
        return report

    def reconcile(self) -> Optional[Any]:
        url = self.endpoint + "/api/v1/reconcile"
        try:
            status, text = self.post(url, b"{}", self.headers(), self.timeout)
        except Transient as exc:
            self.write("WARNING: reconcile call failed (%s); the control plane will reconcile on its own schedule.\n" % exc)
            return None
        if not 200 <= status < 300:
            self.write("WARNING: reconcile returned HTTP %d: %s\n" % (status, text[:300]))
            return None
        try:
            return json.loads(text) if text.strip() else {}
        except ValueError:
            return {"raw": text[:2000]}
