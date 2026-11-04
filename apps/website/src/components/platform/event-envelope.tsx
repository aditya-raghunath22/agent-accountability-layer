import type { ReactNode } from "react";

/** An abridged canonical event (contracts/event-envelope.schema.json v1.0), as it leaves the collector. */
const LINES: { text: string; mark?: number }[] = [
  { text: "{" },
  { text: '  "schema_version": "1.0",' },
  { text: '  "event_id": "evt_47716034f59c4c513bbfd6299c6d37fb",' },
  { text: '  "tenant_id": "nordwind",' },
  { text: '  "source_system": "agent_runtime.orchestrator",' },
  { text: '  "event_type": "tool.call",' },
  { text: '  "occurred_at": "2026-10-06T08:14:03.120Z",' },
  { text: '  "agent": { "agent_id": "ap-intake-de", "agent_version": "2.4.0" },' },
  { text: '  "run": { "run_id": "run_0be9b581c4a3…", "step_id": "b7fdabaa6c80…" },' },
  { text: '  "actor": {', mark: 1 },
  { text: '    "initiating_user_id": "person:p_kbauer",' },
  { text: '    "effective_identity": "agent:ap-intake-de",' },
  { text: '    "identity_type": "agent_service_principal"' },
  { text: "  }," },
  { text: '  "tool": { "tool_id": "erp.post_invoice", "operation_class": "write" },', mark: 2 },
  { text: '  "object": { "system": "erp", "type": "invoice_doc", "ref": "DE01-5100012345" },' },
  { text: '  "action": { "result": "success", "external_ref": "DE01-5100012345" },' },
  { text: '  "attributes": {', mark: 3 },
  { text: '    "invoice_key": "inv_3f9c2a71d04e8b65",' },
  { text: '    "vendor_ref": "V100234",' },
  { text: '    "amount_eur": 12450.00' },
  { text: "  }," },
  { text: '  "redactions": [', mark: 4 },
  { text: '    { "field": "supplier_invoice_number", "action": "hashed" },' },
  { text: '    { "field": "gen_ai.tool.call.arguments", "action": "dropped" },' },
  { text: '    { "field": "gen_ai.tool.call.result", "action": "dropped" }' },
  { text: "  ]," },
  { text: '  "provenance": {', mark: 5 },
  { text: '    "collector_id": "col-nordwind-fra-01",' },
  { text: '    "adapter": "orchestrator_spans", "adapter_version": "0.1.0",' },
  { text: '    "raw_digest": "sha256:1830200e7e21…"' },
  { text: "  }" },
  { text: "}" },
];

const TOKEN = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(\d+(?:\.\d+)?)\b|\b(true|false|null)\b/g;

function highlight(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of line.matchAll(TOKEN)) {
    const i = m.index ?? 0;
    if (i > last) out.push(line.slice(last, i));
    if (m[1] && m[2]) {
      out.push(
        <span key={k++} className="text-[#a99ffb]">
          {m[1]}
        </span>,
        m[2],
      );
    } else if (m[1]) {
      out.push(
        <span key={k++} className="text-[#7fd1c4]">
          {m[1]}
        </span>,
      );
    } else if (m[3]) {
      out.push(
        <span key={k++} className="text-[#f2a77d]">
          {m[3]}
        </span>,
      );
    } else if (m[4]) {
      out.push(
        <span key={k++} className="text-[#f19bb3]">
          {m[4]}
        </span>,
      );
    }
    last = i + m[0].length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

export const ENVELOPE_NOTES: { n: number; title: string; body: string }[] = [
  { n: 1, title: "Three identities, kept apart", body: "Who asked, whose credentials acted, and what kind of principal that was. A delegated human token is never mistaken for an agent." },
  { n: 2, title: "The claim", body: "The agent says it posted DE01-5100012345. The control plane looks for that change document in the ERP's own log." },
  { n: 3, title: "A business key, not the invoice number", body: "invoice_key is a keyed hash of vendor and supplier invoice number. It joins ERP, approvals and payments without exporting either." },
  { n: 4, title: "Every transformation declared", body: "Tool arguments and results never leave your network. What was hashed or dropped is listed on the event itself." },
  { n: 5, title: "Provenance to the raw record", body: "Collector, adapter version and a SHA-256 digest of the source record, so any number can be traced back and verified." },
];

export function EventEnvelopeCode() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0f1424] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)]">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
        <span className="font-mono text-[11px] text-white/70">tool.call · erp.post_invoice</span>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">Abridged · illustrative</span>
      </div>
      <div className="overflow-x-auto">
        <pre className="min-w-max py-4 font-mono text-[12px] leading-[1.7] text-white/80">
          <code>
            {LINES.map((l, i) => (
              <div key={i} className={l.mark ? "bg-[#5b4cf0]/[0.12]" : undefined}>
                <span className="inline-block w-12 select-none pr-3 text-right text-white/25">
                  {l.mark ? (
                    <span className="inline-grid h-[17px] w-[17px] place-items-center rounded-full bg-theta text-[10px] font-semibold text-white">{l.mark}</span>
                  ) : (
                    i + 1
                  )}
                </span>
                <span className="pr-6">{highlight(l.text)}</span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
