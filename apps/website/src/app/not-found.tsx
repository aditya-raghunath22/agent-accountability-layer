import { ThetaMark } from "@/components/logo";
import { ButtonLink, Container, Eyebrow } from "@/components/ui";

export default function NotFound() {
  return (
    <section className="relative overflow-hidden">
      <div className="bg-grid bg-grid-fade pointer-events-none absolute inset-0" aria-hidden="true" />
      <Container className="relative flex min-h-[60vh] flex-col items-start justify-center py-24">
        <ThetaMark className="h-12 w-12" />
        <Eyebrow accent="lifecycle" className="mt-8">
          404 · Unconfirmed
        </Eyebrow>
        <h1 className="mt-4 text-[40px] font-semibold tracking-[-0.03em] sm:text-[52px]">This page has no record.</h1>
        <p className="mt-4 max-w-xl text-[18px] leading-relaxed text-muted">The link may be out of date, or the page may have moved. Let&apos;s get you back to something with evidence behind it.</p>
        <div className="mt-9 flex flex-wrap gap-4">
          <ButtonLink href="/">Back to home</ButtonLink>
          <ButtonLink href="/book-a-demo" variant="secondary">
            Book a Demo
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
