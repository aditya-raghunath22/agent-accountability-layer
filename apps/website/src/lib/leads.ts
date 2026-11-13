/** Shared options and validation for the Book a Demo and Contact forms (used on server and client). */

export const ROLES = [
  "Chief AI Officer / Head of AI",
  "CFO / Finance leadership",
  "CIO / CTO",
  "CISO / Risk / Audit / Compliance",
  "Engineering or AI platform leadership",
  "Operations / Shared services leadership",
  "Procurement",
  "Other",
] as const;

export const COMPANY_SIZES = ["1–499", "500–1,999", "2,000–9,999", "10,000–49,999", "50,000+"] as const;

export const REGIONS = ["Germany", "Rest of EU / EEA", "United Kingdom", "Switzerland", "United States", "Canada", "Other"] as const;

export const WORKFLOWS = [
  "Finance / accounts payable",
  "Customer service",
  "Sales / CRM",
  "HR / people operations",
  "Software engineering",
  "IT / service management",
  "Not in production yet",
] as const;

export const INQUIRY_TYPES = ["General question", "Partnership", "Press", "Careers", "Security or privacy"] as const;

/** Common consumer mailbox domains: the demo form asks for a work address. */
const FREE_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.de", "yahoo.co.uk", "hotmail.com", "hotmail.de", "outlook.com", "outlook.de",
  "live.com", "msn.com", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "pm.me", "gmx.de", "gmx.net", "gmx.com",
  "web.de", "t-online.de", "mail.com", "yandex.com", "zoho.com", "freenet.de", "posteo.de", "tutanota.com", "tuta.io",
]);

export type LeadKind = "demo" | "contact";

export type LeadInput = {
  kind: LeadKind;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  jobTitle: string;
  role: string;
  companySize: string;
  region: string;
  workflows: string[];
  inquiryType: string;
  message: string;
  consent: boolean;
};

export type FieldErrors = Partial<Record<keyof LeadInput, string>>;

/**
 * Result of a submission. Error states echo back what was submitted (`values`) so the form can be
 * refilled even when it is re-rendered from scratch (e.g. a no-JavaScript submission).
 */
export type LeadState =
  | { status: "idle" }
  | { status: "success"; firstName: string }
  | { status: "error"; message: string; errors?: FieldErrors; values?: LeadInput };
export type LeadAction = (prev: LeadState, formData: FormData) => Promise<LeadState>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clip = (s: string, n: number) => s.trim().slice(0, n);

export function parseLead(fd: FormData): { input: LeadInput; errors: FieldErrors } {
  const kind: LeadKind = fd.get("kind") === "contact" ? "contact" : "demo";
  const input: LeadInput = {
    kind,
    firstName: clip(String(fd.get("firstName") ?? ""), 80),
    lastName: clip(String(fd.get("lastName") ?? ""), 80),
    email: clip(String(fd.get("email") ?? ""), 200).toLowerCase(),
    company: clip(String(fd.get("company") ?? ""), 160),
    jobTitle: clip(String(fd.get("jobTitle") ?? ""), 160),
    role: clip(String(fd.get("role") ?? ""), 80),
    companySize: clip(String(fd.get("companySize") ?? ""), 40),
    region: clip(String(fd.get("region") ?? ""), 60),
    workflows: fd
      .getAll("workflows")
      .map(String)
      .filter((w) => (WORKFLOWS as readonly string[]).includes(w))
      .slice(0, WORKFLOWS.length),
    inquiryType: clip(String(fd.get("inquiryType") ?? ""), 60),
    message: clip(String(fd.get("message") ?? ""), 3000),
    consent: fd.get("consent") === "on",
  };

  const errors: FieldErrors = {};
  if (!input.firstName) errors.firstName = "Please enter your first name.";
  if (!input.lastName) errors.lastName = "Please enter your last name.";
  if (!EMAIL_RE.test(input.email)) errors.email = "Please enter a valid email address.";
  else if (kind === "demo" && FREE_DOMAINS.has(input.email.split("@")[1])) errors.email = "Please use your work email address.";
  if (!input.company) errors.company = "Please enter your company.";
  if (kind === "demo") {
    if (!(ROLES as readonly string[]).includes(input.role)) errors.role = "Please choose the option closest to your role.";
    if (!(COMPANY_SIZES as readonly string[]).includes(input.companySize)) errors.companySize = "Please choose a company size.";
    if (!(REGIONS as readonly string[]).includes(input.region)) errors.region = "Please choose a region.";
  } else {
    if (!(INQUIRY_TYPES as readonly string[]).includes(input.inquiryType)) errors.inquiryType = "Please choose a topic.";
    if (input.message.length < 10) errors.message = "Please tell us a little more (at least 10 characters).";
  }
  if (!input.consent) errors.consent = "Please confirm so we can respond to your request.";
  return { input, errors };
}
