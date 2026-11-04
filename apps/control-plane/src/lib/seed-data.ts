import type { AutonomyLevel, MandateRules } from "./mandate-types";

export const DEMO_TENANT = { id: "nordwind", name: "Nordwind Logistics GmbH" };

/** Demo-only collector credential. The DB stores only its SHA-256 hash. */
export const DEMO_COLLECTOR = {
  id: "col-nordwind-fra-01",
  name: "Nordwind collector (Frankfurt DC)",
  location: "Customer network · Frankfurt",
  token: "aal_demo_nordwind_7f3c9a1e5b2d4f60",
};

export const DEMO_PEOPLE = [
  { personId: "p_kbauer", name: "Katrin Bauer", role: "Head of AP DACH" },
  { personId: "p_mschulz", name: "Martin Schulz", role: "Finance Controller DACH" },
  { personId: "p_jdevries", name: "Jeroen de Vries", role: "AP Clerk Benelux" },
  { personId: "p_avisser", name: "Anouk Visser", role: "Finance Manager Benelux" },
  { personId: "p_lhoffmann", name: "Lena Hoffmann", role: "Vendor Master Data Steward" },
  { personId: "p_tweber", name: "Tobias Weber", role: "AP Specialist DACH" },
];

export const DEMO_AGENTS = [
  {
    agentId: "ap-intake-de",
    name: "AP Intake Agent · DACH",
    platform: "orchestrator",
    platformLabel: "In-house orchestrator",
    ownerPersonId: "p_kbauer",
    businessUnit: "Finance Ops DACH",
    costCentre: "CC-4100",
    workflow: "Supplier invoice processing",
    role: "intake",
    description:
      "Reads supplier invoices from the AP mailbox, logs them in the AP tracker, matches vendor and PO in the ERP, and posts or parks the invoice.",
  },
  {
    agentId: "ap-intake-nl",
    name: "AP Intake Agent · Benelux",
    platform: "vendor_platform",
    platformLabel: "Vendor agent platform",
    ownerPersonId: "p_jdevries",
    businessUnit: "Finance Ops Benelux",
    costCentre: "CC-4200",
    workflow: "Supplier invoice processing",
    role: "intake",
    description:
      "The same workflow for NL01, built on a vendor agent platform. It runs with the AP clerk's delegated credentials.",
  },
  {
    agentId: "vendor-master",
    name: "Vendor Master Data Agent",
    platform: "orchestrator",
    platformLabel: "In-house orchestrator",
    ownerPersonId: "p_lhoffmann",
    businessUnit: "Finance Master Data",
    costCentre: "CC-4050",
    workflow: "Vendor creation and bank detail changes",
    role: "subagent",
    description:
      "Called by the intake agents when a vendor is unknown or its bank details differ. Creates vendors and updates bank accounts in the ERP.",
  },
] as const;

const INTAKE_TOOLS = [
  "mail.read_message",
  "mail.send_message",
  "sheets.append_row",
  "erp.lookup_vendor",
  "erp.park_invoice",
  "erp.post_invoice",
  "approval.request",
  "workflow.escalate_to_human",
  "agent.delegate",
];

export const DEMO_MANDATES: {
  agentId: string;
  autonomyLevel: AutonomyLevel;
  note: string;
  rules: MandateRules;
}[] = [
  {
    agentId: "ap-intake-de",
    autonomyLevel: "L3",
    note: "Initial mandate agreed with Head of AP DACH and Finance Controller.",
    rules: {
      allowedTools: INTAKE_TOOLS,
      approvalThresholdEur: 10000,
      sensitiveFieldsRequireApproval: [],
      spendCapRunEur: 2.5,
      spendCapMonthEur: 450,
      identityMode: "agent_identity",
    },
  },
  {
    agentId: "ap-intake-nl",
    autonomyLevel: "L3",
    note: "Initial mandate agreed with Finance Manager Benelux.",
    rules: {
      allowedTools: INTAKE_TOOLS,
      approvalThresholdEur: 10000,
      sensitiveFieldsRequireApproval: [],
      spendCapRunEur: 1.0,
      spendCapMonthEur: 250,
      identityMode: "agent_identity",
    },
  },
  {
    agentId: "vendor-master",
    autonomyLevel: "L2",
    note: "Bank detail changes always need the Vendor Master Data Steward's approval.",
    rules: {
      allowedTools: ["erp.lookup_vendor", "erp.create_vendor", "erp.update_vendor", "approval.request"],
      approvalThresholdEur: null,
      sensitiveFieldsRequireApproval: ["bank_account"],
      spendCapRunEur: 0.5,
      spendCapMonthEur: 60,
      identityMode: "agent_identity",
    },
  },
];
