"""Resolve raw source identities (UPNs, service principals, ERP users) to canonical principals.

Canonical forms (EVENTS.md): agent:<agent_id>, person:<person_id>, system:<name>.
Anything not in the identity map becomes raw:<source>:<value> with identity_type "unknown". Raw values
that look like e-mail addresses are pseudonymised (HMAC) so no address leaves the network.
"""
from __future__ import annotations

import re
from typing import Dict, Optional, Tuple

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+$")


class Principal:
    __slots__ = ("id", "kind", "raw", "masked")

    def __init__(self, pid: Optional[str], kind: str, raw: Optional[str], masked: bool = False):
        self.id = pid
        self.kind = kind  # agent | person | system | unknown | none
        self.raw = raw
        self.masked = masked

    def system_of_record_type(self) -> Optional[str]:
        """identity_type as seen by a system of record."""
        return {"agent": "agent_service_principal", "person": "user", "system": "system",
                "unknown": "unknown"}.get(self.kind)


class IdentityResolver:
    def __init__(self, identity_map: Dict[str, Dict[str, str]], redactor):
        self.redactor = redactor
        self.agents = {k.strip().lower(): v for k, v in (identity_map.get("agents") or {}).items()}
        self.people = {k.strip().lower(): v for k, v in (identity_map.get("people") or {}).items()}
        self.systems = {k.strip().lower(): v for k, v in (identity_map.get("systems") or {}).items()}
        self.unresolved: Dict[str, int] = {}

    def resolve(self, source: str, raw: Optional[str]) -> Principal:
        if raw is None or str(raw).strip() == "":
            return Principal(None, "none", raw)
        key = str(raw).strip().lower()
        if key in self.agents:
            return Principal("agent:" + self.agents[key], "agent", raw)
        if key in self.people:
            return Principal("person:" + self.people[key], "person", raw)
        if key in self.systems:
            return Principal("system:" + self.systems[key], "system", raw)
        label = "%s:%s" % (source, raw)
        self.unresolved[label] = self.unresolved.get(label, 0) + 1
        value = str(raw).strip()
        if EMAIL_RE.match(value):
            return Principal("raw:%s:h_%s" % (source, self.redactor.hmac_hex("principal|" + key)[:12]),
                             "unknown", raw, masked=True)
        return Principal("raw:%s:%s" % (source, value), "unknown", raw)

    def agent_principal(self, agent_id: str) -> str:
        return "agent:" + agent_id
