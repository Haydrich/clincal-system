# Medical laboratory booking for Egypt

An Arabic-first, mobile-first booking experience for patients arriving from Facebook or WhatsApp, with a role-based workspace for laboratory staff.

**Local patient demo.** Search a synthetic catalog, choose a visit type and time, then use the example details to review a request. The lab name remains `[Lab Name]`. The demo does not reserve appointments or send patient details. WhatsApp opens only when the user selects a link. Prices and preparation notes are fictional.

## Patient journey

1. Find the lab's hours and location, or search for a test or package in Arabic or English.
2. Compare prices in Egyptian pounds, package contents and savings, preparation instructions and home collection availability. The demo adds EGP 30 per home visit, regardless of the number of tests.
3. Choose one or more tests, a visit type and a time. Review the details and preparation before submitting.
4. Review the simulated booking and optionally open WhatsApp with a localized message. The FAQ covers hours, location and home visits. The phone link uses a fictional number. WhatsApp uses the configured destination. Private PDF delivery is planned for a later phase.

Arabic is the default. Switching to English updates the layout direction, messages and formatting while preserving the current booking. The theme follows system preference on first visit and remembers an explicit choice.

## Planned architecture

| Layer | Responsibility |
| --- | --- |
| Next.js App Router, React and TypeScript | Public catalog, booking flow and protected staff dashboard |
| Tailwind CSS | Semantic color tokens, mobile layouts and logical spacing in both directions |
| Supabase Auth and PostgreSQL | Staff identity, role permissions, row-level access, bilingual catalog and transactional booking |
| Supabase Storage | Later private result delivery with controlled access |

Public visitors should be able to request an appointment without browsing patient records. The booking operation must check eligibility, capacity and prices at submission. Staff permissions must hold even when a request bypasses the interface.

## Local setup

Use Node.js 24 and pnpm 11.25.0. From a fresh checkout in PowerShell, run

```powershell
git clone https://github.com/Haydrich/clincal-system.git
Set-Location clincal-system
pnpm install --frozen-lockfile
pnpm dev
```

If you already have a checkout, open its root. Start with the [project specification](PROJECT_SPEC.md) and [design system](DESIGN_SYSTEM.md). The [working agreement](AGENTS.md) describes the learning workflow and security boundaries.

Open [the local app](http://127.0.0.1:3000). No Supabase credentials are required for this demo. Selections and example details stay in memory while navigating between the catalog, [About](http://127.0.0.1:3000/about) and [Contact](http://127.0.0.1:3000/contact). Reloading clears them. The booking bar appears only on the home page. Team profiles are fictional and Facebook is a preview. Run `pnpm typecheck` and `pnpm build` to verify the application.

## Local configuration

Use a dedicated Supabase Cloud development project with synthetic records. Docker is optional for this setup. If a local environment file does not yet exist, create it with

```powershell
if (-not (Test-Path -LiteralPath .env.local)) {
    Copy-Item -LiteralPath .env.example -Destination .env.local
}
```

- Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from **Connect** in the Supabase dashboard. The browser and request-scoped server clients in `lib/supabase` validate these settings when called. No booking endpoint, database writes or staff authentication are enabled.
- Set `NEXT_PUBLIC_WHATSAPP_NUMBER` to the WhatsApp account's international number with country code and digits only. If it is blank or invalid, the links are unavailable. The optional [WhatsApp link](https://faq.whatsapp.com/5913398998672934/) carries a fixed greeting or booking enquiry. It excludes all form data, selections and appointment details. The user controls sending.
- Restart the local server after changing the file. [Next.js includes public values in browser bundles at build time](https://nextjs.org/docs/app/guides/environment-variables). Use a public business number for any deployment and rebuild when changing it.

Values prefixed with `NEXT_PUBLIC_` are visible in the browser. Keep privileged keys, real contact details, patient data, exports and results out of the repository. Never attach them to issues or screenshots.

## Roadmap

- **Phase 1** — Model bilingual tests and bookings, then review permissions, row-level security and the booking operation.
- **Phase 2** — Build the bilingual mobile experience, both themes and the staff dashboard.
- **Phase 3** — Review the WhatsApp handoff and add private PDF delivery.
- **Phase 4** — Complete the security, accessibility and operational reviews before deployment.

The [version evidence and decision log](PROJECT_SPEC.md#version-evidence) records the approved baseline and decisions reserved for later phases.
