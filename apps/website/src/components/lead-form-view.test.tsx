import "@/test/dom";
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { LeadAction, LeadState } from "@/lib/leads";
import { LeadFormView } from "./lead-form-view";

afterEach(cleanup);

type AnyField = HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement;
const field = (label: RegExp | string) => screen.getByLabelText(label) as AnyField;
const company = () => field(/^company( \*)?$/i);
const submitButton = () => screen.getByRole("button", { name: /book a demo|send message/i });

async function fillDemoForm(email: string) {
  const user = userEvent.setup();
  await user.type(field(/first name/i), "Maria");
  await user.type(field(/last name/i), "Keller");
  await user.type(field(/work email/i), email);
  await user.type(company(), "Example AG");
  await user.type(field(/job title/i), "Head of AI");
  await user.selectOptions(field(/your role/i), "Chief AI Officer / Head of AI");
  await user.selectOptions(field(/company size/i), "10,000–49,999");
  await user.selectOptions(field(/region/i), "Germany");
  await user.click(screen.getByLabelText("Finance / accounts payable"));
  await user.type(field(/what would you like to see/i), "Invoice agents on two platforms");
  await user.click(screen.getByLabelText(/I agree that ThetaLayer/i));
  return user;
}

function assertDemoFormIntact(email: string) {
  assert.equal(field(/first name/i).value, "Maria");
  assert.equal(field(/last name/i).value, "Keller");
  assert.equal(field(/work email/i).value, email);
  assert.equal(company().value, "Example AG");
  assert.equal(field(/job title/i).value, "Head of AI");
  assert.equal(field(/your role/i).value, "Chief AI Officer / Head of AI");
  assert.equal(field(/company size/i).value, "10,000–49,999");
  assert.equal(field(/region/i).value, "Germany");
  assert.equal((screen.getByLabelText("Finance / accounts payable") as HTMLInputElement).checked, true);
  assert.equal(field(/what would you like to see/i).value, "Invoice agents on two platforms");
  assert.equal((screen.getByLabelText(/I agree that ThetaLayer/i) as HTMLInputElement).checked, true);
}

/** A fake server action that records calls and returns scripted responses in order. */
function fakeServer(...responses: ((fd: FormData) => LeadState | Promise<LeadState>)[]) {
  const calls: FormData[] = [];
  const submit: LeadAction = async (_prev, fd) => {
    calls.push(fd);
    const respond = responses[Math.min(calls.length - 1, responses.length - 1)];
    return respond(fd);
  };
  return { submit, calls };
}

const BUSINESS = "maria.keller@example-ag.de";

test("keeps everything the visitor typed when the server rejects the submission", async () => {
  const server = fakeServer(() => ({ status: "error", message: "Something went wrong on our side. Please try again in a moment." }));
  render(<LeadFormView kind="demo" submit={server.submit} />);
  const user = await fillDemoForm(BUSINESS);
  await user.click(submitButton());

  await screen.findByText(/Something went wrong on our side/);
  assert.equal(server.calls.length, 1);
  assertDemoFormIntact(BUSINESS);
});

test("keeps the form and focuses the field when the server flags it", async () => {
  const server = fakeServer(() => ({ status: "error", message: "Please check the highlighted fields.", errors: { email: "Please use your work email address." } }));
  render(<LeadFormView kind="demo" submit={server.submit} />);
  const user = await fillDemoForm(BUSINESS);
  await user.click(submitButton());

  await screen.findByText("Please use your work email address.");
  assertDemoFormIntact(BUSINESS);
  await waitFor(() => assert.equal(document.activeElement, field(/work email/i)));
  assert.equal(field(/work email/i).getAttribute("aria-invalid"), "true");
});

test("catches a personal email address in the browser, without a round trip", async () => {
  const server = fakeServer(() => ({ status: "success", firstName: "Maria" }));
  render(<LeadFormView kind="demo" submit={server.submit} />);
  const user = await fillDemoForm("maria@gmail.com");
  await user.click(submitButton());

  assert.ok(screen.getByText("Please use your work email address."));
  assert.equal(server.calls.length, 0);
  assertDemoFormIntact("maria@gmail.com");
  assert.equal(document.activeElement, field(/work email/i));
});

test("checks required fields before sending and focuses the first one", async () => {
  const server = fakeServer(() => ({ status: "success", firstName: "" }));
  render(<LeadFormView kind="demo" submit={server.submit} />);
  await userEvent.setup().click(submitButton());

  assert.equal(server.calls.length, 0);
  for (const msg of [
    "Please enter your first name.",
    "Please enter your last name.",
    "Please enter a valid email address.",
    "Please enter your company.",
    "Please choose the option closest to your role.",
    "Please choose a company size.",
    "Please choose a region.",
    "Please confirm so we can respond to your request.",
  ]) {
    assert.ok(screen.getByText(msg), `expected the error "${msg}"`);
  }
  assert.equal(document.activeElement, field(/first name/i));
});

test("clears a field's error as soon as the visitor corrects it", async () => {
  const server = fakeServer(() => ({ status: "success", firstName: "" }));
  render(<LeadFormView kind="demo" submit={server.submit} />);
  const user = userEvent.setup();
  await user.click(submitButton());
  assert.ok(screen.queryByText("Please enter your first name."));

  await user.type(field(/first name/i), "M");
  assert.equal(screen.queryByText("Please enter your first name."), null);
  assert.equal(field(/first name/i).getAttribute("aria-invalid"), null);
  assert.ok(screen.queryByText("Please enter your last name."), "other errors stay until those fields are fixed");
});

test("resubmitting after a rejection sends the same attribution (source page, UTM)", async () => {
  const server = fakeServer(
    () => ({ status: "error", message: "Something went wrong on our side. Please try again in a moment." }),
    (fd) => ({ status: "success", firstName: String(fd.get("firstName")) }),
  );
  window.history.replaceState(null, "", "/book-a-demo?utm_source=linkedin&utm_campaign=launch&ref=x");
  render(<LeadFormView kind="demo" submit={server.submit} />);
  const user = await fillDemoForm(BUSINESS);
  await user.click(submitButton());
  await screen.findByText(/Something went wrong/);
  await user.click(submitButton());
  await screen.findByText(/Thanks, Maria/);

  assert.equal(server.calls.length, 2);
  const [first, second] = server.calls;
  for (const call of [first, second]) {
    assert.equal(call.get("sourcePath"), "/book-a-demo");
    assert.deepEqual(JSON.parse(String(call.get("utm"))), { utm_source: "linkedin", utm_campaign: "launch" });
  }
  window.history.replaceState(null, "", "/");
  assert.equal(second.get("email"), BUSINESS);
});

test("shows the success panel once the server accepts the request", async () => {
  const server = fakeServer((fd) => ({ status: "success", firstName: String(fd.get("firstName")) }));
  render(<LeadFormView kind="demo" submit={server.submit} />);
  const user = await fillDemoForm(BUSINESS);
  await user.click(submitButton());
  await screen.findByText(/Thanks, Maria/);
  assert.equal(server.calls.length, 1);
  assert.equal(server.calls[0].get("company"), "Example AG");
  assert.deepEqual(server.calls[0].getAll("workflows"), ["Finance / accounts payable"]);
});

test("disables the button while a submission is in flight, so it can't be sent twice", async () => {
  let release!: (s: LeadState) => void;
  const server = fakeServer(() => new Promise<LeadState>((r) => (release = r)));
  render(<LeadFormView kind="demo" submit={server.submit} />);
  const user = await fillDemoForm(BUSINESS);
  await user.click(submitButton());
  const button = await screen.findByRole("button", { name: /sending/i });
  assert.equal((button as HTMLButtonElement).disabled, true);
  await user.click(button);
  assert.equal(server.calls.length, 1);
  release({ status: "success", firstName: "Maria" });
  await waitFor(() => screen.getByText(/Thanks, Maria/));
});

test("contact form: requires a topic and a real message before sending", async () => {
  const server = fakeServer(() => ({ status: "success", firstName: "Sam" }));
  render(<LeadFormView kind="contact" submit={server.submit} />);
  const user = userEvent.setup();
  await user.type(field(/first name/i), "Sam");
  await user.type(field(/last name/i), "Lee");
  await user.type(field(/^email/i), "sam@gmail.com");
  await user.type(company(), "Press Co");
  await user.type(field(/^message/i), "Hi");
  await user.click(screen.getByLabelText(/I agree that ThetaLayer/i));
  await user.click(submitButton());

  assert.equal(server.calls.length, 0);
  assert.ok(screen.getByText(/choose a topic/i));
  assert.ok(screen.getByText(/at least 10 characters/i));
  assert.equal(screen.queryByText(/work email/i), null, "personal emails are fine on the contact form");
  assert.equal(field(/^message/i).value, "Hi");
});
