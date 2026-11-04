"use client";

import clsx from "clsx";
import { CheckCircle2, ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { submitLead, type LeadState } from "@/app/book-a-demo/actions";
import { COMPANY_SIZES, INQUIRY_TYPES, REGIONS, ROLES, WORKFLOWS, type LeadKind } from "@/lib/leads";

const input =
  "block w-full rounded-lg border border-line-2 bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-subtle outline-none transition focus:border-theta focus:ring-4 focus:ring-theta/15 aria-[invalid=true]:border-lifecycle";

function Field({ label, name, error, required, children, className }: { label: string; name: string; error?: string; required?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1.5 block text-[13.5px] font-medium text-ink">
        {label}
        {required && <span className="text-lifecycle"> *</span>}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-[13px] text-lifecycle">
          {error}
        </p>
      )}
    </div>
  );
}

export function LeadForm({ kind = "demo" }: { kind?: LeadKind }) {
  const [state, action, pending] = useActionState<LeadState, FormData>(submitLead, { status: "idle" });
  const [startedAt] = useState(() => Date.now());
  const sourceRef = useRef<HTMLInputElement>(null);
  const utmRef = useRef<HTMLInputElement>(null);
  const errors = state.status === "error" ? (state.errors ?? {}) : {};

  useEffect(() => {
    if (sourceRef.current) sourceRef.current.value = window.location.pathname;
    if (utmRef.current) {
      const p = new URLSearchParams(window.location.search);
      const utm: Record<string, string> = {};
      p.forEach((v, k) => {
        if (k.startsWith("utm_")) utm[k] = v;
      });
      utmRef.current.value = JSON.stringify(utm);
    }
  }, []);

  if (state.status === "success") {
    return (
      <div className="rounded-2xl border border-scorecard/30 bg-white p-8" role="status">
        <CheckCircle2 className="h-9 w-9 text-scorecard" />
        <h2 className="mt-5 text-[26px] font-semibold tracking-[-0.02em] text-ink">Thanks{state.firstName ? `, ${state.firstName}` : ""} — we&apos;ve got it.</h2>
        <p className="mt-3 text-[16px] leading-relaxed text-muted">
          {kind === "demo"
            ? "We'll reply within one business day to find a time for a 30-minute walkthrough. If you can, have one agent workflow in mind — we'll show you what its mandate, ledger and scorecard would look like."
            : "We'll get back to you within one business day."}
        </p>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
          <Link href="/platform/how-it-works" className="font-medium text-theta hover:underline">
            How ThetaLayer works →
          </Link>
          <Link href="/pilot" className="font-medium text-theta hover:underline">
            The six-week pilot →
          </Link>
        </div>
      </div>
    );
  }

  const err = (k: keyof typeof errors) => errors[k];
  const aria = (k: keyof typeof errors) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  return (
    <form action={action} noValidate className="rounded-2xl border border-line bg-white p-6 shadow-[0_24px_50px_-30px_rgba(11,15,26,0.3)] sm:p-8">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="startedAt" value={startedAt} />
      <input type="hidden" name="sourcePath" ref={sourceRef} defaultValue="" />
      <input type="hidden" name="utm" ref={utmRef} defaultValue="{}" />
      {/* Honeypot: hidden from people, tempting to bots */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      {state.status === "error" && (
        <div className="mb-6 rounded-lg border border-lifecycle/30 bg-lifecycle-soft px-4 py-3 text-[14px] text-lifecycle" role="alert">
          {state.message}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" name="firstName" error={err("firstName")} required>
          <input id="firstName" name="firstName" autoComplete="given-name" className={input} {...aria("firstName")} />
        </Field>
        <Field label="Last name" name="lastName" error={err("lastName")} required>
          <input id="lastName" name="lastName" autoComplete="family-name" className={input} {...aria("lastName")} />
        </Field>
        <Field label={kind === "demo" ? "Work email" : "Email"} name="email" error={err("email")} required>
          <input id="email" name="email" type="email" autoComplete="email" className={input} {...aria("email")} />
        </Field>
        <Field label="Company" name="company" error={err("company")} required>
          <input id="company" name="company" autoComplete="organization" className={input} {...aria("company")} />
        </Field>

        {kind === "demo" ? (
          <>
            <Field label="Job title" name="jobTitle">
              <input id="jobTitle" name="jobTitle" autoComplete="organization-title" className={input} />
            </Field>
            <Field label="Your role" name="role" error={err("role")} required>
              <select id="role" name="role" defaultValue="" className={input} {...aria("role")}>
                <option value="" disabled>
                  Select…
                </option>
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            <Field label="Company size" name="companySize" error={err("companySize")} required>
              <select id="companySize" name="companySize" defaultValue="" className={input} {...aria("companySize")}>
                <option value="" disabled>
                  Employees…
                </option>
                {COMPANY_SIZES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Region" name="region" error={err("region")} required>
              <select id="region" name="region" defaultValue="" className={input} {...aria("region")}>
                <option value="" disabled>
                  Select…
                </option>
                {REGIONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-[13.5px] font-medium text-ink">Where do you have AI agents today?</legend>
              <div className="flex flex-wrap gap-2">
                {WORKFLOWS.map((w) => (
                  <label key={w} className="cursor-pointer">
                    <input type="checkbox" name="workflows" value={w} className="peer sr-only" />
                    <span className="inline-flex items-center rounded-full border border-line-2 bg-white px-3.5 py-1.5 text-[13.5px] text-ink-2 transition peer-checked:border-theta peer-checked:bg-theta-soft peer-checked:text-theta peer-focus-visible:ring-4 peer-focus-visible:ring-theta/20 hover:border-ink">
                      {w}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        ) : (
          <Field label="Topic" name="inquiryType" error={err("inquiryType")} required className="sm:col-span-2">
            <select id="inquiryType" name="inquiryType" defaultValue="" className={input} {...aria("inquiryType")}>
              <option value="" disabled>
                Select…
              </option>
              {INQUIRY_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
        )}

        <Field label={kind === "demo" ? "What would you like to see? (optional)" : "Message"} name="message" error={err("message")} required={kind === "contact"} className="sm:col-span-2">
          <textarea
            id="message"
            name="message"
            rows={4}
            placeholder={kind === "demo" ? "e.g. We run an invoice-processing agent on two platforms and want cost per invoice and approval compliance." : ""}
            className={clsx(input, "resize-y")}
            {...aria("message")}
          />
        </Field>

        <div className="sm:col-span-2">
          <label className="flex items-start gap-3 text-[13.5px] leading-relaxed text-muted">
            <input type="checkbox" name="consent" className="mt-1 h-4 w-4 shrink-0 rounded border-line-2 accent-[#5b4cf0]" {...aria("consent")} />
            <span>
              I agree that ThetaLayer may use these details to respond to my request, as described in the{" "}
              <Link href="/legal/privacy" className="text-theta underline underline-offset-2">
                privacy policy
              </Link>
              . No newsletters, and we never sell your data.
            </span>
          </label>
          {err("consent") && (
            <p id="consent-error" className="mt-1.5 text-[13px] text-lifecycle">
              {err("consent")}
            </p>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="group mt-7 inline-flex h-[52px] w-full items-stretch font-mono text-[13px] font-medium uppercase tracking-[0.14em] text-white disabled:opacity-70 sm:w-auto"
      >
        <span className="flex flex-1 items-center justify-center gap-2 bg-ink px-7 transition group-hover:bg-ink-2">
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {pending ? "Sending…" : kind === "demo" ? "Book a Demo" : "Send message"}
        </span>
        <span className="flex items-center bg-theta px-3.5 transition group-hover:bg-[#4a3be0]">
          <ChevronRight className="h-4 w-4" strokeWidth={2.25} />
        </span>
      </button>
    </form>
  );
}
