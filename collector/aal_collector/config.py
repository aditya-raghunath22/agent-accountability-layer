"""Collector configuration: JSON file + environment overrides.

Relative paths in the config (sources, spool, output) are resolved against `base_dir`, which is itself
relative to the directory containing the config file (default: that directory).

Environment overrides:
  AAL_COLLECTOR_TOKEN   -> control_plane.token
  AAL_HASH_SALT         -> hash_salt
  AAL_CONTROL_PLANE_URL -> control_plane.endpoint
"""
from __future__ import annotations

import copy
import json
import os
from typing import Any, Dict, Optional

DEFAULT_REDACTION = {
    "drop_tool_arguments": True,
    "drop_tool_results": True,
    "hash_supplier_invoice_numbers": True,
    "hash_ibans": True,
    "hash_message_ids": True,
    "email_domain_only": True,
    "drop_email_subjects": True,
    "drop_cell_values": True,
    "drop_approval_comments": True,
    "enforce_attribute_allow_list": True,
    "outbound_dlp_scan": True,
    "extra_attribute_denylist": [],
}
# Guarantees that can only be documented, never switched off.
FIXED_REDACTION = ("drop_tool_arguments", "drop_tool_results", "drop_email_subjects", "drop_cell_values",
                   "drop_approval_comments", "enforce_attribute_allow_list")


class ConfigError(Exception):
    pass


class Config:
    def __init__(self, data: Dict[str, Any], path: Optional[str] = None, env: Optional[Dict[str, str]] = None):
        env = os.environ if env is None else env
        self.path = os.path.abspath(path) if path else None
        self.data = copy.deepcopy(data)
        d = self.data
        cfg_dir = os.path.dirname(self.path) if self.path else os.getcwd()
        self.base_dir = os.path.normpath(os.path.join(cfg_dir, d.get("base_dir", ".")))

        for key in ("tenant_id", "collector_id", "sources"):
            if not d.get(key):
                raise ConfigError("config is missing required key %r" % key)
        self.tenant_id = d["tenant_id"]
        self.collector_id = d["collector_id"]

        cp = dict(d.get("control_plane") or {})
        if env.get("AAL_CONTROL_PLANE_URL"):
            cp["endpoint"] = env["AAL_CONTROL_PLANE_URL"]
        if env.get("AAL_COLLECTOR_TOKEN"):
            cp["token"] = env["AAL_COLLECTOR_TOKEN"]
        cp.setdefault("endpoint", "http://localhost:3000")
        cp["endpoint"] = cp["endpoint"].rstrip("/")
        cp["batch_size"] = max(1, min(int(cp.get("batch_size", 500)), 500))
        cp["timeout_s"] = float(cp.get("timeout_s", 30))
        self.control_plane = cp

        self.hash_salt = env.get("AAL_HASH_SALT") or d.get("hash_salt")
        if not self.hash_salt:
            raise ConfigError("no hash salt: set AAL_HASH_SALT or config 'hash_salt'")

        redaction = dict(DEFAULT_REDACTION)
        redaction.update(d.get("redaction") or {})
        for key in FIXED_REDACTION:
            if redaction.get(key) is not True:
                raise ConfigError("redaction.%s cannot be disabled: the envelope has no field that could carry this "
                                  "data, it is a fixed guarantee of the collector (see README)" % key)
        self.redaction = redaction

        self.spool_path = self.resolve(d.get("spool_path", ".spool/outbox.db"))
        self.dry_run_output = self.resolve(d.get("dry_run_output", "out/outbound.jsonl"))
        self.schema_path = self.resolve(d["schema_path"]) if d.get("schema_path") else None
        self.collection_time = d.get("collection_time")
        self.identity_map = d.get("identity_map") or {}
        self.agents = d.get("agents") or {}
        self.pricing = d.get("pricing") or {}
        self.sources = []
        for src in d["sources"]:
            if "adapter" not in src or "path" not in src:
                raise ConfigError("each source needs 'adapter' and 'path': %r" % (src,))
            s = dict(src)
            s["path"] = self.resolve(src["path"])
            for k in ("invoice_index_path",):
                if s.get(k):
                    s[k] = self.resolve(s[k])
            s.setdefault("enabled", True)
            self.sources.append(s)

    def resolve(self, p: str) -> str:
        p = os.path.expanduser(p)
        return p if os.path.isabs(p) else os.path.normpath(os.path.join(self.base_dir, p))

    @property
    def token(self) -> Optional[str]:
        return self.control_plane.get("token")

    @classmethod
    def load(cls, path: str, env: Optional[Dict[str, str]] = None) -> "Config":
        try:
            with open(path, "r", encoding="utf-8") as fh:
                data = json.load(fh)
        except FileNotFoundError:
            raise ConfigError("config file not found: %s" % path)
        except ValueError as exc:
            raise ConfigError("config file %s is not valid JSON: %s" % (path, exc))
        return cls(data, path, env)
