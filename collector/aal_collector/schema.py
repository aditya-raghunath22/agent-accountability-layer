"""Minimal JSON-Schema validator for the subset used by contracts/event-envelope.schema.json.

Supported keywords: type (incl. type arrays), enum, required, properties, additionalProperties
(bool or schema), items, minLength, minimum, pattern. `format` and annotation keywords are ignored.
"""
from __future__ import annotations

import json
import os
import re
from typing import Any, Dict, List

_HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_SCHEMA_PATH = os.path.normpath(os.path.join(_HERE, "..", "..", "contracts", "event-envelope.schema.json"))


def _is_type(value, name):
    if name == "null":
        return value is None
    if name == "boolean":
        return isinstance(value, bool)
    if name == "integer":
        if isinstance(value, bool):
            return False
        return isinstance(value, int) or (isinstance(value, float) and value.is_integer())
    if name == "number":
        return isinstance(value, (int, float)) and not isinstance(value, bool)
    if name == "string":
        return isinstance(value, str)
    if name == "object":
        return isinstance(value, dict)
    if name == "array":
        return isinstance(value, list)
    raise ValueError("unsupported schema type %r" % name)


def _same(a, b):
    """JSON equality (True != 1, 1 == 1.0)."""
    if isinstance(a, bool) or isinstance(b, bool):
        return isinstance(a, bool) and isinstance(b, bool) and a == b
    return a == b


class Validator:
    def __init__(self, schema: Dict[str, Any]):
        self.schema = schema
        self._patterns = {}

    @classmethod
    def from_file(cls, path=None):
        with open(path or DEFAULT_SCHEMA_PATH, "r", encoding="utf-8") as fh:
            return cls(json.load(fh))

    def errors(self, instance) -> List[str]:
        out: List[str] = []
        self._validate(instance, self.schema, "", out)
        return out

    def is_valid(self, instance) -> bool:
        return not self.errors(instance)

    def _pattern(self, p):
        rx = self._patterns.get(p)
        if rx is None:
            rx = self._patterns[p] = re.compile(p)
        return rx

    def _validate(self, value, schema, path, out):
        if schema is True or schema is None:
            return
        if schema is False:
            out.append("%s: not allowed" % (path or "/"))
            return
        where = path or "/"

        if "type" in schema:
            types = schema["type"] if isinstance(schema["type"], list) else [schema["type"]]
            if not any(_is_type(value, t) for t in types):
                out.append("%s: expected type %s, got %s" % (where, "|".join(types), type(value).__name__))
                return

        if "enum" in schema and not any(_same(value, e) for e in schema["enum"]):
            out.append("%s: %r is not one of %r" % (where, value, schema["enum"]))

        if isinstance(value, str):
            if "minLength" in schema and len(value) < schema["minLength"]:
                out.append("%s: shorter than %d characters" % (where, schema["minLength"]))
            if "pattern" in schema and not self._pattern(schema["pattern"]).search(value):
                out.append("%s: %r does not match pattern %s" % (where, value, schema["pattern"]))

        if isinstance(value, (int, float)) and not isinstance(value, bool):
            if "minimum" in schema and value < schema["minimum"]:
                out.append("%s: %r is less than minimum %r" % (where, value, schema["minimum"]))

        if isinstance(value, dict):
            for key in schema.get("required", []):
                if key not in value:
                    out.append("%s: missing required property %r" % (where, key))
            props = schema.get("properties", {})
            additional = schema.get("additionalProperties", True)
            for key, item in value.items():
                child = "%s/%s" % (path, key)
                if key in props:
                    self._validate(item, props[key], child, out)
                elif additional is False:
                    out.append("%s: additional property %r is not allowed" % (where, key))
                elif isinstance(additional, dict):
                    self._validate(item, additional, child, out)

        if isinstance(value, list) and "items" in schema:
            for i, item in enumerate(value):
                self._validate(item, schema["items"], "%s/%d" % (path, i), out)
