import copy
import json
import os

from aal_collector.config import Config
from aal_collector.envelope import event_id

COLLECTOR_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEMO_CONFIG = os.path.join(COLLECTOR_DIR, "config", "collector.demo.json")


def demo_config_data():
    with open(DEMO_CONFIG, "r", encoding="utf-8") as fh:
        return json.load(fh)


def config_for(base_dir, **overrides):
    """Demo config re-rooted at base_dir (sources expected under base_dir/sample_sources)."""
    data = demo_config_data()
    data["base_dir"] = base_dir
    data.update(overrides)
    return Config(data, path=None, env={})


def valid_envelope(n=0, **changes):
    env = {
        "schema_version": "1.0",
        "event_id": event_id("nordwind", "erp.change_log", "chg-%d" % n),
        "tenant_id": "nordwind",
        "source_system": "erp.change_log",
        "source_event_id": "chg-%d" % n,
        "event_type": "app.audit",
        "occurred_at": "2026-10-06T08:14:03.120Z",
        "observed_at": "2026-11-04T06:00:00.000Z",
        "actor": {"effective_identity": "agent:ap-intake-de", "identity_type": "agent_service_principal"},
        "tool": {"tool_id": "erp.invoice_posted", "operation": "invoice_posted", "operation_class": "write"},
        "object": {"system": "erp", "type": "invoice_doc", "ref": "DE01-51000%05d" % n},
        "action": {"result": "success"},
        "attributes": {"entity": "DE01", "channel": "api", "amount_eur": 12450.0},
        "sensitivity": ["financial"],
        "redactions": [{"field": "supplier_invoice_number", "action": "hashed"}],
        "provenance": {"collector_id": "col-test", "adapter": "erp_change_log", "adapter_version": "0.1.0",
                       "raw_digest": "sha256:" + "a" * 64},
    }
    env = copy.deepcopy(env)
    env.update(changes)
    return env
