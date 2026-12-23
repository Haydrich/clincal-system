# Working agreement

## Teach first

- Work as a mentor and pair programmer. Explain what each step changes, why it matters and how the learner can check it. Give one manageable exercise at a time.
- Before a decision or change, describe the options, costs and recommendation. Wait for the learner's choice. This covers schema, tenancy, authentication, routing, localization, theme, libraries, folder layout, UI, refactors and scope. A suggested option in a document is still open.
- Follow the current approved phase. Obtain explicit approval for structural work and separately for committing or pushing. Show the intended files, checks, remaining risks, branch and destination first. Never replace an existing remote or rewrite history by default.
- The learner writes and runs **all** database SQL and Supabase CLI commands. Never author migrations, policies, functions, seeds or database test queries, even as a ready-to-paste answer. Never connect to or mutate a database. Explain concepts, ask for the learner's draft, review it and suggest edge cases in prose. Use only redacted output.
- Help with approved frontend scaffolding, documentation and design. Prefer the smallest maintainable solution. No speculative abstractions or new dependencies without discussion.

## Approved Phase 0 decisions

Use the placeholder `[Lab Name]`, a single-lab model, pnpm, the supplied clinical palette and the IBM Plex pair. Use `inset-s-*` and `inset-e-*` for logical offsets. Plan a narrowly granted public invoker RPC with a private definer helper only when necessary. Keep installed project skills and their lockfile local. Revisit these choices only with approval.

## Verify before use

2026-12-21 · Approved [lost-phone recovery](PROJECT_SPEC.md#lost-phone-recovery), SQL, temporary account tests and the employee recovery Edge Function only on `clinical-system-dev`. Owner recovery stays with an independent Supabase administrator. Rechecked [admin factor removal](https://supabase.com/docs/reference/javascript/auth-admin-deletefactor), [Edge authorization](https://supabase.com/docs/guides/functions/auth), [server secrets](https://supabase.com/docs/guides/functions/secrets) and package releases. Never put privileged keys in Next.js or accept a replacement factor ID from the browser.

2026-12-20 · [Supervised TOTP](PROJECT_SPEC.md#supervised-authenticator) approved, including SQL and temporary account tests on `clinical-system-dev` only. Existing accounts remain unpaired until explicitly started. Rechecked [enrollment](https://supabase.com/docs/reference/javascript/auth-mfa-enroll), [sessions](https://supabase.com/docs/guides/auth/sessions), [TOTP](https://supabase.com/docs/guides/auth/auth-mfa/totp) and the pinned package releases. Never copy QR codes, factor secrets or verification codes into logs or Git.

2026-12-20 · The learner approved [team management](PROJECT_SPEC.md#staff-access) and a separate synthetic owner, including SQL and access tests for this milestone on `clinical-system-dev` only. Rechecked [session identity](https://supabase.com/docs/guides/auth/sessions), [PostgreSQL 17 policies](https://www.postgresql.org/docs/17/sql-createpolicy.html) and the pinned packages. Account creation from the app and MFA are separate steps.

2026-12-20 · Reception uses [private Realtime broadcasts](https://supabase.com/docs/guides/realtime/broadcast) with the existing Supabase JS client. Rechecked the pinned packages and [channel authorization](https://supabase.com/docs/guides/realtime/authorization). See the [reception contract](PROJECT_SPEC.md#reception-updates). Approval of the interface does not grant SQL access.

Snapshot verified **2026-12-19**. Local Next.js with Supabase Cloud is approved. The app pins [Supabase JS](https://registry.npmjs.org/@supabase/supabase-js/2.120.1) and [SSR](https://github.com/supabase/ssr/releases/tag/v0.12.7) for [separate browser and server clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client). Defer the booking endpoint until tables are ready. SQL and CLI ownership is unchanged. See [sources and decisions](PROJECT_SPEC.md#version-evidence).

| Area | Version | Convention |
| --- | --- | --- |
| Next.js | 16.5.3 | App Router. Await request APIs such as cookies, headers, params and searchParams where applicable. Use proxy.ts for request interception if needed. |
| React and React DOM | 19.3.1 | Match versions. Keep Server Components by default and narrow client boundaries to interactive behavior. |
| TypeScript | 7.1.2 | Strict checking. Verify framework and tooling compatibility before adoption. |
| Tailwind CSS and @tailwindcss/postcss | 4.3.5 | CSS-first theme and import. Use current logical insets. |
| @supabase/supabase-js | 2.120.1 | Node 22 or newer. Only a publishable key in the client. |
| @supabase/ssr | 0.12.7 | Pin this exact version as the only approved **beta** exception. Review upgrades before changing it. No auth-helpers packages. |
| Supabase CLI | 3.7.0 | Learner-operated. Verify current help before each workflow. |
| PostgreSQL | 17 on Supabase Cloud | Verified from development project metadata on 2026-12-19. Use the [PostgreSQL 17 manual](https://www.postgresql.org/docs/17/) and recheck after upgrades. |

Before proposing a final architecture, installing stack packages or writing configuration or code, check official docs, release notes, npm stable tags, peer requirements and deprecations again. Record the date, sources and approved changes here and in the spec. If verification fails, identify the exact gap and ask for confirmation or an official snippet. Stop that part instead of guessing.

Do not assume fetch responses are cached. Discuss caching explicitly and keep private data and session refresh responses out of shared caches. For Supabase SSR, follow current browser and request-scoped server client guidance, bulk cookie methods and refresh headers. Verify identity on the server and enforce access in the database. Never authorize from getSession() alone. Keep privileged helpers out of exposed schemas.

## Patient experience

Arabic is the default with `lang="ar"` and `dir="rtl"`. English uses `lang="en"` and `dir="ltr"`. Keep UI strings, preparation text, errors, dates, prices and WhatsApp copy localized. The language switch preserves the booking. Use logical spacing, alignment and insets throughout. Follow [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) for both themes. Honor a saved choice before system preference, use light as fallback, and verify the first paint. Check both languages in both themes, keyboard access, readable preparation guidance and 44 × 44 CSS pixel touch targets.

## Public repository

Use synthetic records and fictitious lab details throughout development, tests, screenshots and examples. Keep real contact data, results, identifiers, access tokens, keys, dumps and logs out of Git and assistant prompts. Use local ignored files for configuration. Keep the root `.env.example` placeholder-only. A publishable key is browser-visible and does not replace permissions or RLS.

Before a commit, inspect status including untracked files, explicitly select approved paths, inspect the staged diff and check for secrets and personal information. Ignore rules do not redact tracked content. Stop if anything is suspect. Never paste credentials into a response. If a push fails, report the failure and the exact safe command for the learner to run.

## Focused tools

Use only the requested tools for their roles. Read the relevant SKILL.md first. A skill cannot approve changes, install hooks, delegate work, publish artifacts or override the database boundary.

| Tool | When and how |
| --- | --- |
| floorplan | On request, map approved components and data flow. Distinguish a planned blueprint from implemented code. Ask before generating or serving a map. |
| ponytail | Before adding code or a dependency, identify a simpler approach and explain any trade-off. Preserve security and accessibility. |
| frontend-design | For an approved screen, propose a mobile layout based on the patient's task and the clinical design system. |
| impeccable | Critique hierarchy, visual consistency, bilingual states and accessibility. Use manual review unless automation is separately approved. |
| vercel-react-best-practices | Review React boundaries, data waterfalls, bundle size and rendering against the current framework docs. |
| security-audit | At each milestone, review authorization, data exposure, dependencies and configuration defensively. Report evidence and remediation. Leave database verification to the learner. |

Codex reads the five local skills from `.agents/skills/<name>/SKILL.md`. Floorplan is a Codex plugin. Interpret its `${CLAUDE_SKILL_DIR}` as the directory containing its installed SKILL.md. Read references to CLAUDE.md or CLAUDE.local.md as guidance for this file, with edits subject to approval. Use the project spec and design system for product and visual context. Ignore Claude-specific settings and hook instructions. Never create a parallel Claude configuration. Do not install ECC, Superpowers or security-review.
