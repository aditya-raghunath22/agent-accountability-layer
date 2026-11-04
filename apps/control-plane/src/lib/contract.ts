import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
// Bundled copy of /contracts/event-envelope.schema.json (kept in sync by scripts/sync-contract.ts and a test),
// shared with the Python collector: one contract on both sides of the trust boundary.
import schema from "@/contracts/event-envelope.schema.json";

let validator: ValidateFunction | null = null;

export function contractSchema(): Record<string, unknown> {
  return schema as Record<string, unknown>;
}

function getValidator(): ValidateFunction {
  if (!validator) {
    const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
    validator = ajv.compile(contractSchema());
  }
  return validator;
}

export function validateEnvelope(event: unknown): { ok: true } | { ok: false; errors: string[] } {
  const v = getValidator();
  if (v(event)) return { ok: true };
  return {
    ok: false,
    errors: (v.errors ?? []).slice(0, 5).map((e) => `${e.instancePath || "/"} ${e.message ?? "invalid"}`),
  };
}
