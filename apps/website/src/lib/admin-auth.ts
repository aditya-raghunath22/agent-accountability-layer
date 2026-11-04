import crypto from "node:crypto";

/**
 * Basic auth for the internal lead list. Locked unless LEADS_ADMIN_PASSWORD is set
 * (open only in local development, where there is no real data).
 */
const USER = process.env.LEADS_ADMIN_USER || "thetalayer";
const PASSWORD = process.env.LEADS_ADMIN_PASSWORD || "";

const eq = (a: string, b: string) =>
  crypto.timingSafeEqual(crypto.createHash("sha256").update(a).digest(), crypto.createHash("sha256").update(b).digest());

export function adminAuthorized(authorization: string | null): boolean {
  if (!PASSWORD) return process.env.NODE_ENV === "development";
  const m = /^Basic\s+(.+)$/i.exec(authorization ?? "");
  if (!m) return false;
  const decoded = Buffer.from(m[1], "base64").toString("utf8");
  const i = decoded.indexOf(":");
  if (i < 0) return false;
  const u = eq(decoded.slice(0, i), USER);
  const p = eq(decoded.slice(i + 1), PASSWORD);
  return u && p;
}

export const adminChallenge = () =>
  new Response("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="ThetaLayer leads", charset="UTF-8"', "Cache-Control": "no-store" },
  });
