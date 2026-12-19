# Medical laboratory booking for Egypt

An Arabic-first, mobile-first booking experience for patients arriving from Facebook or WhatsApp, with a role-based workspace for laboratory staff.

**Phase 0 complete.** The project is designed for a single lab, identified here as `[Lab Name]` until a public name is chosen. The repository contains the specification, design system and engineering guidelines. The application, database and deployment are planned. There is no live booking service or patient data here.

## Patient journey

1. Find the lab's hours and location, or search for a test or package in Arabic or English.
2. Compare prices in Egyptian pounds, preparation instructions and home collection availability.
3. Choose one or more tests, a visit type and a time. Review the details and preparation before submitting.
4. Receive a clear booking status and optionally open a localized WhatsApp message. Private PDF delivery is planned for a later phase.

The interface will default to Arabic with right-to-left layout. English will switch the entire experience to left-to-right, including messages and formatting. Light and dark themes will follow system preference on first visit and remember an explicit choice.

## Planned architecture

| Layer | Responsibility |
| --- | --- |
| Next.js App Router, React and TypeScript | Public catalog, booking flow and protected staff dashboard |
| Tailwind CSS | Semantic color tokens, mobile layouts and logical spacing in both directions |
| Supabase Auth and PostgreSQL | Staff identity, role permissions, row-level access, bilingual catalog and transactional booking |
| Supabase Storage | Later private result delivery with controlled access |

Public visitors should be able to request an appointment without browsing patient records. The booking operation must check eligibility, capacity and prices at submission. Staff permissions must hold even when a request bypasses the interface.

## Local setup

Git is sufficient to review this phase. To inspect a fresh checkout in PowerShell, run

```powershell
git clone https://github.com/Haydrich/clincal-system.git
Set-Location clincal-system
git status --short --branch
```

If you already have a checkout, open its root. Start with the [project specification](PROJECT_SPEC.md) and [design system](DESIGN_SYSTEM.md). The [working agreement](AGENTS.md) describes the learning workflow and security boundaries.

There is no package manifest, development server or migration to run yet. The planned client stack requires Node.js 22 or newer and uses pnpm. Installation and database setup instructions will follow as those components are built.

When client development begins, use a dedicated Supabase development project containing only synthetic records. If a local environment file does not yet exist, create it with

```powershell
if (-not (Test-Path -LiteralPath .env.local)) {
    Copy-Item -LiteralPath .env.example -Destination .env.local
}
```

Set only the project URL and publishable key in that file. Values prefixed with `NEXT_PUBLIC_` are visible in the browser. Keep privileged keys, real contact details, patient data, exports and results out of the repository. Never attach them to issues or screenshots.

## Roadmap

- **Phase 1** — Model bilingual tests and bookings, then review permissions, row-level security and the booking operation.
- **Phase 2** — Build the bilingual mobile experience, both themes and the staff dashboard.
- **Phase 3** — Add optional WhatsApp handoff and private PDF delivery.
- **Phase 4** — Complete the security, accessibility and operational reviews before deployment.

The [version evidence and decision log](PROJECT_SPEC.md#version-evidence) records the approved baseline and decisions reserved for later phases.
