"use client";

import { submitLead } from "@/app/book-a-demo/actions";
import type { LeadKind } from "@/lib/leads";
import { LeadFormView } from "./lead-form-view";

export function LeadForm({ kind = "demo" }: { kind?: LeadKind }) {
  return <LeadFormView kind={kind} submit={submitLead} />;
}
