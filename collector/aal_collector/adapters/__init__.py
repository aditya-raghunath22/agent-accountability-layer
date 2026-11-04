"""Source adapters: read source-native exports and emit canonical events.

Each adapter yields `Unit`s: one raw source record (exactly as read) together with the canonical
events produced from it. `preview` uses this pairing to show RAW vs EXPORTED side by side.
"""
from __future__ import annotations

import glob
import os
from typing import Any, Dict, Iterator, List, Optional

from .. import __version__


class Unit:
    __slots__ = ("raw", "events", "label", "skipped")

    def __init__(self, raw: Any, events: List[Any], label: str = "", skipped: Optional[str] = None):
        self.raw = raw
        self.events = events  # EventBuilder instances
        self.label = label
        self.skipped = skipped  # reason when the record intentionally produces no events


class Adapter:
    name = "base"
    source_system = ""
    version = __version__
    file_pattern = "*"

    def __init__(self, ctx, source: Dict[str, Any]):
        self.ctx = ctx
        self.source = source
        self.path = source["path"]

    def files(self, pattern: Optional[str] = None) -> List[str]:
        if os.path.isdir(self.path):
            return sorted(glob.glob(os.path.join(self.path, pattern or self.file_pattern)))
        if os.path.exists(self.path):
            return [self.path]
        raise FileNotFoundError("source path not found for %s: %s" % (self.name, self.path))

    def iter_units(self) -> Iterator[Unit]:
        raise NotImplementedError

    def event(self, event_type, source_event_id, occurred_at, raw):
        from ..envelope import EventBuilder
        return EventBuilder(self.ctx, self, event_type, source_event_id, occurred_at, raw)


def registry():
    from .approvals import ApprovalsAdapter
    from .erp_change_log import ErpChangeLogAdapter
    from .erp_payments import ErpPaymentsAdapter
    from .mail_audit import MailAuditAdapter
    from .orchestrator_spans import OrchestratorSpansAdapter
    from .sheets_activity import SheetsActivityAdapter
    from .vendor_platform import VendorPlatformAdapter

    adapters = [OrchestratorSpansAdapter, VendorPlatformAdapter, MailAuditAdapter, SheetsActivityAdapter,
                ErpChangeLogAdapter, ErpPaymentsAdapter, ApprovalsAdapter]
    return {a.name: a for a in adapters}


ALIASES = {
    "orchestrator": "orchestrator_spans",
    "agent_runtime.orchestrator": "orchestrator_spans",
    "vendor_platform": "vendor_platform",
    "agent_runtime.vendor_platform": "vendor_platform",
    "mail": "mail_audit",
    "mail.exchange_audit": "mail_audit",
    "sheets": "sheets_activity",
    "sheets.workbook_audit": "sheets_activity",
    "erp": "erp_change_log",
    "erp.change_log": "erp_change_log",
    "payments": "erp_payments",
    "erp.payments": "erp_payments",
    "approvals": "approvals",
    "approvals.workflow": "approvals",
}


def adapter_name(name: str) -> Optional[str]:
    reg = registry()
    if name in reg:
        return name
    return ALIASES.get(name)
