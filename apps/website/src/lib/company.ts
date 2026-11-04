/**
 * Legal entity details used by the Imprint, Privacy policy and Terms.
 * ⚠️ Replace every value in [brackets] before announcing the site publicly.
 */
export const COMPANY = {
  legalName: "[Legal entity name, e.g. ThetaLayer GmbH]",
  legalForm: "[Legal form, e.g. GmbH]",
  street: "[Street and number]",
  postalCode: "[Postal code]",
  city: "Berlin",
  country: "Germany",
  managingDirectors: "[Managing director(s)]",
  registerCourt: "[Register court, e.g. Amtsgericht Charlottenburg]",
  registerNumber: "[Commercial register number, e.g. HRB 000000 B]",
  vatId: "[VAT ID per §27a UStG, e.g. DE000000000]",
  email: "[Contact email, e.g. hello@thetalayer.io]",
  phone: "[Phone number (optional)]",
  privacyEmail: "[Privacy contact email, e.g. privacy@thetalayer.io]",
  dpo: "[Data Protection Officer name and contact, or remove if not required]",
  contentResponsible: "[Person responsible for content per §18(2) MStV, with address]",
  ukRepresentative: "[UK representative under Art. 27 UK GDPR, if required]",
  supervisoryAuthority: {
    name: "Berliner Beauftragte für Datenschutz und Informationsfreiheit",
    url: "https://www.datenschutz-berlin.de",
  },
} as const;

export const LEGAL_UPDATED = "November 4, 2026";
