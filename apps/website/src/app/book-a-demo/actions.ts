"use server";

import crypto from "node:crypto";
import { after } from "next/server";
import { headers } from "next/headers";
import { getSql } from "@/lib/db";
import { confirmToRequester, notifyTeam } from "@/lib/email";
import { parseLead, type FieldErrors } from "@/lib/leads";

export type LeadState = { status: "idle" } | { status: "success"; firstName: string } | { status: "error"; message: string; errors?: FieldErrors };

const MAX_PER_HOUR = 5;
const MIN_FILL_MS = 2500;

/** Salted, daily-rotating hash: enough for rate limiting, useless for tracking. Never store the raw IP. */
function ipHash(ip: string) {
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.LEAD_IP_SALT || "thetalayer-website";
  return crypto.createHash("sha256").update(`${salt}|${day}|${ip}`).digest("hex").slice(0, 32);
}

function safeUtm(raw: string): Record<string, string> {
  try {
    const obj = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]) {
      if (typeof obj[k] === "string") out[k] = (obj[k] as string).slice(0, 120);
    }
    return out;
  } catch {
    return {};
  }
}

export async function submitLead(_prev: LeadState, fd: FormData): Promise<LeadState> {
  // Bots: hidden honeypot filled, or the form submitted implausibly fast. Pretend success; store nothing.
  const startedAt = Number(fd.get("startedAt") ?? 0);
  if (String(fd.get("website") ?? "") !== "" || (startedAt && Date.now() - startedAt < MIN_FILL_MS)) {
    return { status: "success", firstName: String(fd.get("firstName") ?? "").slice(0, 40) };
  }

  const { input, errors } = parseLead(fd);
  if (Object.keys(errors).length) return { status: "error", message: "Please check the highlighted fields.", errors };

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  const hash = ipHash(ip);
  const sourcePath = String(fd.get("sourcePath") ?? "").slice(0, 200) || null;
  const referrer = (h.get("referer") ?? "").slice(0, 300) || null;
  const utm = safeUtm(String(fd.get("utm") ?? "{}"));

  const sql = getSql();
  let id: number | null = null;
  if (sql) {
    try {
      const [{ n }] = await sql<{ n: number }[]>`
        select count(*)::int as n from leads where ip_hash = ${hash} and created_at > now() - interval '1 hour'`;
      if (n >= MAX_PER_HOUR) return { status: "error", message: "Too many requests from your network. Please try again in an hour, or email us." };
      const [row] = await sql<{ id: number }[]>`
        insert into leads (kind, first_name, last_name, email, company, job_title, role, company_size, region, workflows,
                           inquiry_type, message, consent, source_path, referrer, utm, ip_hash)
        values (${input.kind}, ${input.firstName}, ${input.lastName}, ${input.email}, ${input.company}, ${input.jobTitle || null},
                ${input.role || null}, ${input.companySize || null}, ${input.region || null}, ${input.workflows},
                ${input.inquiryType || null}, ${input.message || null}, ${input.consent}, ${sourcePath}, ${referrer},
                ${JSON.stringify(utm)}::text::jsonb, ${hash})
        returning id`;
      id = Number(row.id);
    } catch (e) {
      console.error("[lead] database error", e);
      return { status: "error", message: "Something went wrong on our side. Please try again in a moment." };
    }
  } else {
    console.info("[lead] (no DATABASE_URL) new lead", { ...input, sourcePath, utm });
  }

  // Notifications run after the response is sent; the visitor never waits on email delivery.
  after(async () => {
    const notified = await notifyTeam(input, { id, sourcePath });
    await confirmToRequester(input);
    if (sql && id) {
      await sql`update leads set notified = ${notified} where id = ${id}`.catch(() => {});
      // Retention: hashed IPs are only needed for short-term abuse protection
      await sql`update leads set ip_hash = null where ip_hash is not null and created_at < now() - interval '30 days'`.catch(() => {});
    }
  });

  return { status: "success", firstName: input.firstName };
}
