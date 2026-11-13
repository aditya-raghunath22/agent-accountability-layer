"use client";

import clsx from "clsx";
import { CheckCircle2, ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { COMPANY_SIZES, INQUIRY_TYPES, REGIONS, ROLES, WORKFLOWS, parseLead, type FieldErrors, type LeadAction, type LeadKind, type LeadState } from "@/lib/leads";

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

/** Visual order of the validated fields, used to move focus to the first problem. */
const FIELD_ORDER = ["firstName", "lastName", "email", "company", "role", "companySize", "region", "inquiryType", "message", "consent"] as const;

/** Where the visitor came from, read at submit time so it is never lost between attempts. */
function attribution() {
  const utm: Record<string, string> = {};
  new URLSearchParams(window.location.search).forEach((value, key) => {
    if (key.startsWith("utm_")) utm[key] = value;
  });
  return { sourcePath: window.location.pathname, utm: JSON.stringify(utm) };
}

function focusFirstInvalid(form: HTMLFormElement | null, errors: FieldErrors) {
  const first = FIELD_ORDER.find((k) => errors[k]);
  if (first) form?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
}

/** The Book a Demo / Contact form UI. `submit` is the server action (injected so the form can be tested in isolation). */
export function LeadFormView({ kind = "demo", submit }: { kind?: LeadKind; submit: LeadAction }) {
  const [state, action, pending] = useActionState<LeadState, FormData>(submit, { status: "idle" });
  const [startedAt] = useState(() => Date.now());
  const formRef = useRef<HTMLFormElement>(null);

  // Errors found in the browser before anything is sent (the server re-validates everything).
  const [clientErrors, setClientErrors] = useState<FieldErrors | null>(null);
  // Fields the visitor has changed since the errors were shown: their messages are hidden.
  const [edited, setEdited] = useState<ReadonlySet<string>>(() => new Set());
  // A new server response replaces the previous one, so start tracking edits afresh.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    setEdited(new Set());
  }

  const activeErrors: FieldErrors = clientErrors ?? (state.status === "error" ? (state.errors ?? {}) : {});
  const errors: FieldErrors = Object.fromEntries(Object.entries(activeErrors).filter(([k]) => !edited.has(k)));
  const hadFieldErrors = Object.keys(activeErrors).length > 0;
  const banner = clientErrors ? "Please check the highlighted fields." : state.status === "error" ? state.message : null;
  const showBanner = banner !== null && (!hadFieldErrors || Object.keys(errors).length > 0);
  // Echoed by the server on error: refills the form if it was rendered from scratch (no-JavaScript submission)
  const v = state.status === "error" ? state.values : undefined;

  // After a server-side rejection, take the visitor to the first field that needs attention
  useEffect(() => {
    if (state.status === "error" && state.errors) focusFirstInvalid(formRef.current, state.errors);
  }, [state]);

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

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    // Handling the submit here (instead of letting React run `action` directly) stops React 19 from
    // resetting the form after every attempt, so nothing the visitor typed is lost when a
    // submission is rejected. `action` stays on the <form> for the no-JavaScript fallback.
    e.preventDefault();
    if (pending) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const { errors: found } = parseLead(fd);
    setEdited(new Set());
    if (Object.keys(found).length > 0) {
      setClientErrors(found);
      focusFirstInvalid(form, found);
      return;
    }
    setClientErrors(null);
    const { sourcePath, utm } = attribution();
    fd.set("sourcePath", sourcePath);
    fd.set("utm", utm);
    startTransition(() => action(fd));
  }

  function onEdit(e: FormEvent<HTMLFormElement>) {
    const name = (e.target as HTMLInputElement).name;
    if (name && name in activeErrors && !edited.has(name)) setEdited((prev) => new Set(prev).add(name));
  }

  const err = (k: keyof typeof errors) => errors[k];
  const aria = (k: keyof typeof errors) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} onChange={onEdit} noValidate className="rounded-2xl border border-line bg-white p-6 shadow-[0_24px_50px_-30px_rgba(11,15,26,0.3)] sm:p-8">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="startedAt" value={startedAt} />
      {/* Honeypot: hidden from people, tempting to bots */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      {showBanner && (
        <div className="mb-6 rounded-lg border border-lifecycle/30 bg-lifecycle-soft px-4 py-3 text-[14px] text-lifecycle" role="alert">
          {banner}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" name="firstName" error={err("firstName")} required>
          <input id="firstName" name="firstName" defaultValue={v?.firstName} autoComplete="given-name" className={input} {...aria("firstName")} />
        </Field>
        <Field label="Last name" name="lastName" error={err("lastName")} required>
          <input id="lastName" name="lastName" defaultValue={v?.lastName} autoComplete="family-name" className={input} {...aria("lastName")} />
        </Field>
        <Field label={kind === "demo" ? "Work email" : "Email"} name="email" error={err("email")} required>
          <input id="email" name="email" defaultValue={v?.email} type="email" autoComplete="email" className={input} {...aria("email")} />
        </Field>
        <Field label="Company" name="company" error={err("company")} required>
          <input id="company" name="company" defaultValue={v?.company} autoComplete="organization" className={input} {...aria("company")} />
        </Field>

        {kind === "demo" ? (
          <>
            <Field label="Job title" name="jobTitle">
              <input id="jobTitle" name="jobTitle" defaultValue={v?.jobTitle} autoComplete="organization-title" className={input} />
            </Field>
            <Field label="Your role" name="role" error={err("role")} required>
              <select id="role" name="role" defaultValue={v?.role ?? ""} className={input} {...aria("role")}>
                <option value="" disabled>
                  Select…
                </option>
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
            <Field label="Company size" name="companySize" error={err("companySize")} required>
              <select id="companySize" name="companySize" defaultValue={v?.companySize ?? ""} className={input} {...aria("companySize")}>
                <option value="" disabled>
                  Employees…
                </option>
                {COMPANY_SIZES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Region" name="region" error={err("region")} required>
              <select id="region" name="region" defaultValue={v?.region ?? ""} className={input} {...aria("region")}>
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
                    <input type="checkbox" name="workflows" value={w} defaultChecked={v?.workflows.includes(w)} className="peer sr-only" />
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
            <select id="inquiryType" name="inquiryType" defaultValue={v?.inquiryType ?? ""} className={input} {...aria("inquiryType")}>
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
            defaultValue={v?.message}
            placeholder={kind === "demo" ? "e.g. We run an invoice-processing agent on two platforms and want cost per invoice and approval compliance." : ""}
            className={clsx(input, "resize-y")}
            {...aria("message")}
          />
        </Field>

        <div className="sm:col-span-2">
          <label className="flex items-start gap-3 text-[13.5px] leading-relaxed text-muted">
            <input type="checkbox" name="consent" defaultChecked={v?.consent} className="mt-1 h-4 w-4 shrink-0 rounded border-line-2 accent-[#5b4cf0]" {...aria("consent")} />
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
