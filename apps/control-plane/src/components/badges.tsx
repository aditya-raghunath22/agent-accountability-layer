import { Badge } from "./ui";
import { CONFIDENCE, EVIDENCE, EXCEPTION_TYPES, OUTCOMES, REVIEW_STATUS, SEVERITY } from "@/lib/labels";

export function OutcomeBadge({ outcome }: { outcome: string }) {
  const o = OUTCOMES[outcome] ?? { label: outcome, tone: "slate" as const, help: "" };
  return (
    <Badge tone={o.tone} dot title={o.help}>
      {o.label}
    </Badge>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  const s = SEVERITY[severity] ?? { label: severity, tone: "slate" as const };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function ReviewBadge({ status }: { status: string }) {
  const s = REVIEW_STATUS[status] ?? { label: status, tone: "slate" as const };
  return (
    <Badge tone={s.tone} dot>
      {s.label}
    </Badge>
  );
}

export function ExceptionTypeLabel({ type }: { type: string }) {
  const t = EXCEPTION_TYPES[type];
  return (
    <span className="text-xs font-medium text-slate-600" title={t?.help}>
      {t?.label ?? type}
    </span>
  );
}

export function ConfidenceBadge({ label, value }: { label: string; value?: number | null }) {
  const c = CONFIDENCE[label] ?? { label, tone: "slate" as const };
  return (
    <Badge tone={c.tone} title={value != null ? `Weakest evidence link: ${Math.round(value * 100)}%` : undefined}>
      {c.label}
      {value != null && label !== "gap" && <span className="opacity-70">{Math.round(value * 100)}%</span>}
    </Badge>
  );
}

export function EvidenceBadge({ status }: { status: string }) {
  const e = EVIDENCE[status];
  if (!e || !e.label) return null;
  return (
    <Badge tone={e.tone} dot title={e.help}>
      {e.label}
    </Badge>
  );
}
