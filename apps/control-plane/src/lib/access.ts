import crypto from "node:crypto";

/**
 * Shared-password access for the hosted demo (HTTP basic auth).
 * Disabled when AAL_BASIC_AUTH_PASSWORD is unset, so local development stays open.
 */
const USER = process.env.AAL_BASIC_AUTH_USER ?? "nordwind";
const PASSWORD = process.env.AAL_BASIC_AUTH_PASSWORD ?? "";

export const accessProtected = () => PASSWORD.length > 0;

function safeEqual(a: string, b: string) {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function isAuthorized(authorization: string | null): boolean {
  if (!accessProtected()) return true;
  const m = /^Basic\s+(.+)$/i.exec(authorization ?? "");
  if (!m) return false;
  let decoded = "";
  try {
    decoded = Buffer.from(m[1], "base64").toString("utf8");
  } catch {
    return false;
  }
  const i = decoded.indexOf(":");
  if (i < 0) return false;
  // Evaluate both comparisons so timing doesn't reveal which part was wrong
  const userOk = safeEqual(decoded.slice(0, i), USER);
  const passOk = safeEqual(decoded.slice(i + 1), PASSWORD);
  return userOk && passOk;
}

export const unauthorizedResponse = () =>
  new Response("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Agent Accountability demo", charset="UTF-8"' },
  });

/** Runtime switches for the hosted deployment. */
export const flags = {
  /** Destructive "Reset demo tenant" (deletes evidence). Off in the shared app. */
  allowReset: process.env.AAL_ALLOW_RESET !== "false",
  /** Rebuild derived state after every ingest batch. Off on serverless; the collector calls /reconcile at the end. */
  reconcileOnIngest: process.env.AAL_RECONCILE_ON_INGEST !== "false",
};
