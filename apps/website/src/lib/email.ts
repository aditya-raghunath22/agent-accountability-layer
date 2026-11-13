import "server-only";
import type { LeadInput } from "./leads";

/** Transactional email via Resend's REST API (EU region). Silently skipped when no API key is configured. */
const API = "https://api.resend.com/emails";
const DOMAIN = process.env.RESEND_EMAIL_DOMAIN || "thetalayer.io";
const FROM_NOTIFY = `ThetaLayer Website <notifications@${DOMAIN}>`;
const FROM_TEAM = `ThetaLayer <team@${DOMAIN}>`;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function send(payload: Record<string, unknown>): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info("[email] RESEND_API_KEY not set; skipping", payload.subject);
    return false;
  }
  try {
    const res = await fetch(API, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("[email] Resend error", res.status, await res.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (e) {
    console.error("[email] send failed", e);
    return false;
  }
}

function rows(input: LeadInput): [string, string][] {
  return [
    ["Name", `${input.firstName} ${input.lastName}`],
    ["Email", input.email],
    ["Company", input.company],
    ["Job title", input.jobTitle || "–"],
    ...(input.kind === "demo"
      ? ([
          ["Role", input.role],
          ["Company size", input.companySize],
          ["Region", input.region],
          ["Agent workflows", input.workflows.join(", ") || "–"],
        ] as [string, string][])
      : ([["Topic", input.inquiryType]] as [string, string][])),
    ["Message", input.message || "–"],
  ];
}

export async function notifyTeam(input: LeadInput, meta: { id: number | null; sourcePath: string | null }): Promise<boolean> {
  const to = (process.env.LEAD_NOTIFY_EMAIL || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!to.length) return false;
  const label = input.kind === "demo" ? "Demo request" : "Contact request";
  const table = rows(input)
    .map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;color:#5b6475;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;color:#0b0f1a">${esc(v).replace(/\n/g, "<br>")}</td></tr>`)
    .join("");
  const html = `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5">
<p style="font:600 11px/1 ui-monospace,monospace;letter-spacing:.2em;text-transform:uppercase;color:#5b4cf0;margin:0 0 12px">${label}${meta.id ? ` · #${meta.id}` : ""}</p>
<h2 style="margin:0 0 16px;font-size:20px;color:#0b0f1a">${esc(input.firstName)} ${esc(input.lastName)} · ${esc(input.company)}</h2>
<table style="border-collapse:collapse">${table}</table>
<p style="margin-top:20px;color:#8a93a3;font-size:12px">Submitted on thetalayer.io${meta.sourcePath ? ` (${esc(meta.sourcePath)})` : ""}. Reply to this email to answer ${esc(input.firstName)} directly. All leads: https://thetalayer.io/leads</p>
</div>`;
  const text = rows(input).map(([k, v]) => `${k}: ${v}`).join("\n");
  return send({
    from: FROM_NOTIFY,
    to,
    reply_to: input.email,
    subject: `${label}: ${input.firstName} ${input.lastName} (${input.company})`,
    html,
    text,
  });
}

/** Confirmation to the requester. Enabled with LEAD_CONFIRMATION_EMAIL=true; replies go to LEAD_REPLY_TO. */
export async function confirmToRequester(input: LeadInput): Promise<boolean> {
  if (process.env.LEAD_CONFIRMATION_EMAIL !== "true") return false;
  const replyTo = process.env.LEAD_REPLY_TO || undefined;
  const demo = input.kind === "demo";
  const what = demo ? "demo request" : "message";
  const next = demo
    ? "We'll get back to you within one business day to find a time for a 30-minute walkthrough. If you can, have one agent workflow in mind: we'll show you what its mandate, ledger and scorecard would look like."
    : "We'll get back to you within one business day.";
  const reply = replyTo ? "If there's anything you'd like to add, just reply to this email." : "";
  const footer = `You're receiving this email because you submitted the ${demo ? "Book a Demo" : "contact"} form at thetalayer.io. We don't send newsletters, and we never sell your data.`;
  const html = `<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#0b0f1a;max-width:560px">
<p>Hi ${esc(input.firstName)},</p>
<p>Thanks for your interest in ThetaLayer. We've received your ${what}.</p>
<p>${esc(next)}</p>
${reply ? `<p>${esc(reply)}</p>` : ""}
<p>— The ThetaLayer team<br><span style="color:#5b6475">The accountability plane for AI agents · <a href="https://thetalayer.io" style="color:#5b4cf0">thetalayer.io</a></span></p>
<p style="margin-top:28px;font-size:12px;color:#8a93a3">${esc(footer)}</p>
</div>`;
  const text = [`Hi ${input.firstName},`, "", `Thanks for your interest in ThetaLayer. We've received your ${what}.`, "", next, ...(reply ? ["", reply] : []), "", "— The ThetaLayer team", "The accountability plane for AI agents · https://thetalayer.io", "", footer].join("\n");
  return send({ from: FROM_TEAM, to: [input.email], ...(replyTo ? { reply_to: replyTo } : {}), subject: `We've received your ${what} — ThetaLayer`, html, text });
}
