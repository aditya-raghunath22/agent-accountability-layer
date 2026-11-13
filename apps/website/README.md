# thetalayer.io — company website

Next.js 16 (App Router), Tailwind v4, statically rendered except the lead form and `/leads`.

```bash
npm install
npm run dev -- -p 3100          # http://localhost:3100 (leads are logged to the console without DATABASE_URL)
npx tsc --noEmit && npx eslint src
```

| Path | Purpose |
|---|---|
| `CONTENT_BRIEF.md` | Positioning, voice, facts and **claims rules** for all copy |
| `src/lib/site.ts` | Navigation (header mega menu, footer) |
| `src/lib/company.ts` | Legal entity details for imprint/privacy/terms — **replace the [placeholders]** |
| `src/components/` | Design system: `ui.tsx`, `logo.tsx`, header/footer, `page-hero`, `cta-band`, `mocks` (coded product UI), `plane-diagram`, `lead-form` |
| `src/app/book-a-demo/actions.ts` | Server action: validation, honeypot + timing trap, hashed-IP rate limit, insert, Resend alert |
| `src/app/leads` | Internal lead list + CSV export (basic auth via `src/proxy.ts`) |
| `scripts/migrate.ts` | Creates the `leads` table (`DATABASE_URL=<unpooled> npx tsx scripts/migrate.ts`) |

Environment (Vercel project `theta-layer/thetalayer-website`): `DATABASE_URL`, `RESEND_API_KEY`, `RESEND_EMAIL_DOMAIN`
(from the Neon and Resend integrations), `LEAD_NOTIFY_EMAIL`, `LEADS_ADMIN_USER`, `LEADS_ADMIN_PASSWORD`, `LEAD_IP_SALT`;
`LEAD_CONFIRMATION_EMAIL=true` + `LEAD_REPLY_TO` (confirmation to the requester; replies go to that address).
