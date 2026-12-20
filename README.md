# Medical laboratory booking for Egypt

An Arabic-first, mobile-first booking experience for patients arriving from Facebook or WhatsApp, with a role-based workspace for laboratory staff.

**Development only.** The local app saves requests in Supabase Cloud. Use fictional details and the built-in example phone number. The lab name remains `[Lab Name]`. Prices and preparation notes are examples. No confirmation messages go out automatically.

## Patient journey

1. Find the lab's hours and location, or search for a test or package in Arabic or English.
2. Compare prices in Egyptian pounds, package contents and savings, preparation instructions and home collection availability. The demo adds EGP 30 per home visit, regardless of the number of tests.
3. Choose one or more tests, a visit type and a time. Review the details and preparation before submitting.
4. Keep the reference number. Staff confirm or cancel the pending request in the reception dashboard. Patients can optionally open WhatsApp with a localized message. The FAQ covers hours, location and home visits. The phone link uses a fictional number. WhatsApp uses the configured destination. Private PDF delivery is planned for a later phase.

Arabic is the default. Switching to English updates the layout direction, messages and formatting while preserving the current booking. The theme follows system preference on first visit and remembers an explicit choice.

## Architecture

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
```

If you already have a checkout, open its root. Start with the [project specification](PROJECT_SPEC.md) and [design system](DESIGN_SYSTEM.md). The [working agreement](AGENTS.md) describes the learning workflow and security boundaries.

Configure the development project below, then run `pnpm dev` and open [the local app](http://127.0.0.1:3000). Unsubmitted selections stay in memory while navigating between the catalog, [About](http://127.0.0.1:3000/about) and [Contact](http://127.0.0.1:3000/contact). Reloading clears them. Submitted requests persist. The booking bar appears only on the home page. Team profiles are fictional and Facebook is a preview. Run `pnpm typecheck` and `pnpm build` to verify the application.

## Local configuration

Use a dedicated Supabase Cloud development project with synthetic records. Docker is optional for this setup. If a local environment file does not yet exist, create it with

```powershell
if (-not (Test-Path -LiteralPath .env.local)) {
    Copy-Item -LiteralPath .env.example -Destination .env.local
}
```

- Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from **Connect** in the Supabase dashboard. The browser and request-scoped server clients in `lib/supabase` validate these settings when called. The app uses no privileged server key.
- Set `NEXT_PUBLIC_WHATSAPP_NUMBER` to the WhatsApp account's international number with country code and digits only. If it is blank or invalid, the links are unavailable. The optional [WhatsApp link](https://faq.whatsapp.com/5913398998672934/) carries a fixed greeting or booking enquiry. It excludes all form data, selections and appointment details. The user controls sending.
- Restart the local server after changing the file. [Next.js includes public values in browser bundles at build time](https://nextjs.org/docs/app/guides/environment-variables). Use a public business number for any deployment and rebuild when changing it.

Values prefixed with `NEXT_PUBLIC_` are visible in the browser. Keep privileged keys, real contact details, patient data, exports and results out of the repository. Never attach them to issues or screenshots.

## Trying the booking flow

The development database already has the three [migrations](supabase/migrations). For an empty development project, apply them once in filename order. Keep the private schema out of the Data API. Never put staff passwords or access tokens in Git.

1. On the home page, select a test, choose a visit and use the example details. The next seven days start tomorrow in Cairo. Each displayed time accepts one request across both visit types. A pending request holds its time until cancelled.
2. `GET /api/slots` lists free times. `POST /api/bookings` submits a request UUID and selected catalog keys. PostgreSQL validates the selection and saves the current names and prices together. A retry with the same UUID and details returns the same reference. The development limit is six requests per phone number in ten minutes.
3. Open [staff sign-in](http://127.0.0.1:3000/staff/login). An administrator provisions a confirmed test user in Supabase Auth and grants the matching user ID an active `receptionist` row in `public.staff`. Signing in alone grants no access to patient records. There is no public staff registration.
4. In [reception](http://127.0.0.1:3000/staff), filter by date or status and open the matching reference. Confirm the request or cancel it to release the time. Staff can change status only.
5. In each open dashboard tab, select **Enable sound** to preview the chime and hear new requests. Choose **Mute alerts** to keep visual notifications only. **View latest** clears filters and returns to page one. Live updates require the [private channel setup](PROJECT_SPEC.md#reception-updates). If the channel is unavailable, the dashboard checks every 15 seconds while online. Manual refresh remains available.

Run the [booking regression test](supabase/tests/booking.sql) against the synthetic development database with an available slot and fewer than five recent example requests. It checks anonymous and non-staff permissions, pricing, retries and slot conflicts inside a rolled-back transaction.

## Remaining work

- Review real capacity, retention, rate limits, authentication settings and operational controls before collecting patient data.
- **Phase 3** — Review the WhatsApp handoff and add private PDF delivery.
- **Phase 4** — Complete the security, accessibility and operational reviews before deployment.

The [version evidence and decision log](PROJECT_SPEC.md#version-evidence) records the approved baseline and decisions reserved for later phases.
