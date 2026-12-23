# Laboratory booking for Egypt

**Development implementation · 19 December 2026**

A patient following a Facebook or WhatsApp link on a phone should be able to find a test in Arabic or English, understand its preparation and price, and request a visit. Staff need a separate, permission-controlled view of the same booking. The public project uses synthetic data throughout.

The local Next.js app reads the development catalog, saves pending bookings and supports email and password sign-in for reception staff. The learner authorized schema changes and synthetic tests for this work on `clinical-system-dev` only. See the [development walkthrough](README.md#trying-the-booking-flow) and [working agreement](AGENTS.md). Production deployment is pending.

## Version evidence

Checked on 2026-12-19 against official documentation and the npm registry's `latest` metadata. These versions form the Phase 0 baseline. Recheck at the point of installation. A registry tag alone does not guarantee a stable API or compatibility across the stack.

| Component | Observed release | Evidence and implications |
| --- | --- | --- |
| Next.js | [16.5.3](https://registry.npmjs.org/next/16.5.3) | [Installation](https://nextjs.org/docs/app/getting-started/installation) and [v16 guide](https://nextjs.org/docs/app/guides/upgrading/version-16). Node minimum 20.9. Use App Router, async request APIs and the proxy.ts convention if interception is needed. |
| React and React DOM | [19.3.1](https://registry.npmjs.org/react/19.3.1) and [19.3.1](https://registry.npmjs.org/react-dom/19.3.1) | [React releases](https://react.dev/versions) and [Next.js component boundaries](https://nextjs.org/docs/app/getting-started/server-and-client-components). Keep versions aligned and minimize client JavaScript. |
| TypeScript | [7.1.2](https://registry.npmjs.org/typescript/7.1.2) | [Compiler](https://www.typescriptlang.org/download/) and [strict mode](https://www.typescriptlang.org/tsconfig/strict.html). Verify a clean type check and framework build before accepting the combination. |
| Tailwind CSS and PostCSS plugin | [4.3.5](https://registry.npmjs.org/tailwindcss/4.3.5) and [4.3.5](https://registry.npmjs.org/@tailwindcss/postcss/4.3.5) | [Next.js guide](https://tailwindcss.com/docs/installation/framework-guides/nextjs) and [CSS theme variables](https://tailwindcss.com/docs/theme). Use @tailwindcss/postcss, the Tailwind CSS import and CSS-first configuration. |
| Supabase JS | [2.120.1](https://registry.npmjs.org/@supabase/supabase-js/2.120.1) | [Client installation](https://supabase.com/docs/reference/javascript/installing) and [API keys](https://supabase.com/docs/guides/api/api-keys). Requires Node 22 or newer, the higher runtime floor here. |
| Supabase SSR | [0.12.7](https://registry.npmjs.org/@supabase/ssr/0.12.7) | [Supabase calls this beta](https://supabase.com/docs/guides/auth/server-side). It accepts supabase-js ^2.114.0. An exception is approved for this exact version. Review changes before any upgrade. Avoid deprecated auth helpers. |
| Supabase CLI | [3.7.0](https://github.com/supabase/cli/releases/tag/v3.7.0) | [CLI setup](https://supabase.com/docs/guides/local-development/cli/getting-started). The learner chooses a supported install method and checks its help. A local stack requires a compatible container runtime. |
| PostgreSQL | [17 on Supabase Cloud](https://www.postgresql.org/docs/17/) | Development project metadata reported 17.12.0.010 on 2026-12-19. Recheck after [hosted upgrades](https://supabase.com/docs/guides/platform/upgrading). |

## Approved decisions

| Area | Decision |
| --- | --- |
| Lab identity | Keep the placeholder `[Lab Name]` until a public name is approved. Keep real lab contact details out of Git. |
| Tenancy | Serve a single lab to keep relationships and access checks simple. |
| Booking permissions | Expose a narrowly granted invoker RPC. Use a restricted, private definer helper only if elevated privileges are essential. |
| Local development | On 2026-12-19, verified [Next.js environment variables](https://nextjs.org/docs/app/guides/environment-variables), [Supabase SSR clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client) and [WhatsApp click to chat](https://faq.whatsapp.com/5913398998672934/). Use local Next.js with a Supabase Cloud development project. |
| SSR | Pin @supabase/ssr to 0.12.7 as the sole approved beta exception. Review cookie handling and authentication changes before upgrading. |
| Visual identity | Use the supplied clinical light and dark palette, IBM Plex Sans Arabic and IBM Plex Sans. Use current Tailwind logical inset utilities. |
| Tooling | Use pnpm. The verified environment has Node 24.24.0 and pnpm 11.25.0. Run type checking and a production build after changes. |
| Local skills | Keep the five project skill installations and their generated lockfile out of Git. Floorplan is installed separately as a Codex plugin. |

## Supervised Authenticator

Approved 2026-12-20 for development only. Use the existing [Supabase TOTP API](https://supabase.com/docs/guides/auth/auth-mfa/totp) with Google Authenticator. Rechecked the package versions, peers, deprecations and linked release notes below. No new dependencies. Enrollment is opt-in per account. The owner starts a ten-minute window at `/staff/team`. Staff scan the QR at `/staff/verify` and verify a code. The owner enters the request reference from the employee's screen to approve that factor. The owner's own enrollment completes after verification. Protect the owner account first.

The [pairing migration](supabase/migrations/20261220185022_supervised_staff_totp.sql) uses the verified TOTP factor ID, the session factor and both the session and JWT assurance levels. Review the managed Auth columns on upgrade. The app never persists the QR or TOTP secret. A matching code proves access to the enrolled secret. Copies of that secret can generate the same codes on other devices.

Starting enrollment pauses access to bookings, reception alerts on new subscriptions and team management for that account. An expired window keeps access blocked. An owner can reopen an expired employee window or renew their own. An existing Realtime connection may still receive empty invalidation events pending reauthorization. Database checks protect the actual data. Keep the verification UI deployed while accounts are paired.

For a missing approved factor or lost device follow [lost-phone recovery](#lost-phone-recovery). Never return a paired account to password-only access.

Temporary development accounts exercised denial before approval, wrong and replayed approvals, expired windows, a different verified factor, removal of the approved factor, and sign-in with a new code after sign-out. Browser checks used generated test codes and never enrolled the existing lab accounts.

## Lost phone recovery

Approved 2026-12-21 for development only. Rechecked pinned npm versions, stable tags, peers, deprecations and the release notes linked below. The [Edge Function](supabase/functions/recover-reception/index.ts) uses the existing Supabase JS version. Keep [JWT verification](https://supabase.com/docs/guides/functions/auth) enabled, responses uncached, and [privileged credentials](https://supabase.com/docs/guides/functions/secrets) in the function runtime. No web app dependencies added.

**Receptionist** — If identity cannot be checked immediately, disable access. Verify identity in person. A paired owner uses the team page and a fresh code from their own authenticator. The [recovery migration](supabase/migrations/20261221123302_supervised_lost_phone_recovery.sql) binds a two-minute request to the target, current pairing, manager session and unverified challenge. A verified challenge is consumed once. Only the latest request per manager is valid. The function locks access before [removing the approved factor](https://supabase.com/docs/reference/javascript/auth-admin-deletefactor). A failure during removal leaves access blocked. Refresh and retry with a new manager code. A previously suspended employee stays suspended until manually reactivated. Require a fresh login and normal supervised pairing. If other factors exist, investigate separately with a Supabase administrator.

**Owner** — Maintain independent access to Supabase. Verify the owner outside the app. Only the trusted database administrator can run the two steps of `private.recover_lab_owner` with the same verified user ID. Start with `lock` and confirm the target is disabled. In Supabase Auth revoke affected sessions, secure the password, and remove the compromised factors. Use `reopen` only after all old factors are gone and the owner is present. Require a new login, pairing within ten minutes and a test sign-in. If interrupted, keep the account locked until the administrator can complete the checks. The website and Edge Function have no owner recovery permission.

The application denies pre-recovery sessions using the membership cutoff, even after token refresh. This is separate from revoking Supabase Auth sessions. Treat a compromised password as a separate incident. Before release, rehearse the administrative procedure and review [factor replacement guidance](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html), including independent notifications.

**Development checks, 2026-12-21** — Used disposable accounts. Rejected employee and self resets, a prior login challenge, incorrect codes, repeat approvals and an early reopen. Checked the manager dialog in both languages and themes at 320, 390 and 1280 CSS pixels. Verified the employee replacement and approval flow, a simulated interruption, retry, a previously disabled account and denial of old sessions. Tested the administrator lock and reopen steps with simulated factor removal on a temporary owner. No real phone or administrator dashboard was used. The private request table deliberately has RLS and no direct client policies.

## Staff access

Approved 2026-12-20 for development. An active owner can manage receptionist access at `/staff/team`. Receptionists see their own membership. Both roles keep reception access. Only an owner may change a receptionist's active flag. The app cannot create accounts, delete users, promote staff or change an owner. Keep the synthetic owner's credentials local and separate. Manager-supervised Authenticator enrollment follows review of these controls.

Check the current user's membership and [session](https://supabase.com/docs/guides/auth/sessions) in the database. Require a new sign-in after reactivation. Recheck the managed session columns when upgrading Supabase Auth. Keep the [proxy check](https://nextjs.org/docs/app/guides/authentication) and [row policies](https://supabase.com/docs/guides/database/postgres/row-level-security) independent. Keep staff pages private and uncached.

Rechecked npm versions, peers, deprecations and release notes for [Next.js](https://github.com/vercel/next.js/releases/tag/v16.5.3), [Supabase JS](https://github.com/supabase/supabase-js/releases/tag/v2.120.1) and [SSR](https://github.com/supabase/ssr/releases/tag/v0.12.7) on 2026-12-20. No dependency changes.

Development checks on 2026-12-20 covered the [access migration](supabase/migrations/20261220183730_owner_manage_reception.sql), anonymous and receptionist denials, blocked promotions and owner edits, and disabling and restoring a temporary receptionist. The old session stayed blocked after token refresh. A new login restored bookings and the live connection. A visible online staff screen checks membership every 15 seconds and on return to the tab. Already displayed data may remain until the next successful check. Reviewed both themes and languages at 320, 390 and 1280 CSS pixels. Removed the temporary account.

## Reception updates

Approved 2026-12-20. The dashboard subscribes to the private `staff:bookings` topic. The [notification migration](supabase/migrations/20261220160410_private_reception_booking_alerts.sql) was applied to `clinical-system-dev` only. A trigger sends a `bookings_changed` signal after an insert or a change of status. Realtime adds a message ID. No booking ID or patient details are included. The dashboard reads the authorized list again. Only active staff can subscribe to the private broadcast. Browser clients have no broadcast write policy.

Opening the dashboard sets a silent baseline. A newer booking triggers a visual alert and an optional chime. Status changes refresh silently. Refresh after rejoining, going online or returning to the tab. Check every 15 seconds while disconnected from the channel and online. Verify the private channel with two staff sessions and a denied non-staff session before deployment.

Verified the existing [Supabase JS release](https://github.com/supabase/supabase-js/releases), [private channel authorization](https://supabase.com/docs/guides/realtime/authorization), [React effect cleanup](https://react.dev/reference/react/useEffect) and [browser audio activation](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay) on 2026-12-20. No package changes.

Development check on 2026-12-20 used separate patient and staff browser sessions. After enabling audio, one synthetic booking produced one private signal, a matching reference and a two-note chime with no refresh click. Cancellation produced another signal without a chime. The test booking was removed. Anonymous subscription was denied and a non-staff authenticated role saw no messages. Browser audio was measured before the output device.

## Decisions for later phases

The development schedule uses a shared capacity of one per slot. Review live capacity, retention, staff provisioning, owner permissions and deployment before launch. Catalog management and PDF delivery remain out of scope for the reception dashboard.

## Phase 0 · Foundations

The approved deliverables are the project specification, design system, working agreement, README, placeholder environment template and Git ignore rules. Application and database work begin in later phases.

## Phase 1 · Database design and access

1. Start with a paper design for a catalog test in the single-lab model. Specify what one row means, what identifies it, what must be present and what may change.
2. Plan Arabic and English test names and preparation guidance, prices in EGP, active status and home collection eligibility. Distinguish missing preparation guidance from an explicit statement that none is required. Discuss packages, membership, duplicate tests and historical price handling before adding relationships.
3. Sketch booking items, visit mode, availability, time slots, patient contact needs and allowed status transitions. Agree on Cairo time display, capacity, simultaneous submissions, retries and the minimum retention period for each sensitive field.
4. Draw an access matrix for anonymous visitors, signed-in staff and owners. Cover public catalog reads, booking creation, staff updates and pricing. Limit exposed objects and grants, require RLS for exposed tables and deny unauthorized access by default. UI visibility alone cannot enforce a role.
5. Review [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [database functions](https://supabase.com/docs/guides/database/functions) and [PostgreSQL function security](https://www.postgresql.org/docs/current/sql-createfunction.html). Keep SECURITY DEFINER functions outside exposed schemas. If approved, restrict ownership and execution, pin an empty search path and qualify object names. Check authorization inside privileged operations.
6. Define the public RPC contract before implementation. Validate active tests, authoritative prices, visit eligibility and capacity together. Reject duplicate submissions safely, prevent overbooking, limit abuse and return minimal confirmation data. Public callers must have no general read access to patient records.

**Exit check** — The learner explains each relationship, writes and runs the database work and demonstrates allowed and denied cases with synthetic records. Review concurrent slot requests, altered totals and unauthorized direct access attempts.

## Phase 2 · Bilingual mobile web and dashboard

- Home presents hours, location, booking and a WhatsApp entry point. Show AR / EN and theme controls in navigation. Handle mobile in-app browsers and slow connections.
- Catalog searches both names in either locale. Show packages, EGP prices, collection eligibility and preparation before selection. Keep selected tests visible across locale changes.
- Booking covers one or more tests, lab or home collection, a slot, minimum patient details, preparation review and a clear submission outcome. Retain input on recoverable errors. A received request and a confirmed appointment are distinct states.
- Dashboard enforces the approved role matrix for sign-in, bookings, status changes, catalog and prices. Follow [Supabase's Next.js guide](https://supabase.com/docs/guides/auth/server-side/nextjs). Use separate browser and per-request server clients, getAll/setAll cookie handling, refresh headers and server-verified claims. Check authorization at each protected action.
- Follow [Next.js data fetching](https://nextjs.org/docs/app/getting-started/fetching-data). Fetch is uncached by default. Decide public catalog freshness explicitly. Never share cached patient, staff or session responses. Review [locale routing](https://nextjs.org/docs/app/guides/internationalization) and the [design system](DESIGN_SYSTEM.md) before building.

**Exit check** — Walk the booking and staff flows in Arabic and English, light and dark, at mobile widths and with a keyboard. Verify role denials, an occupied slot, retry handling, a slow response and the first paint of a returning visitor.

## Phase 3 · WhatsApp and private results

After successful submission, offer a localized, prefilled wa.me link. Opening it is optional and user-initiated. Avoid names, test details, results, credentials and private URLs in the message. A WhatsApp action cannot change booking status. Agree on the template and fallback when WhatsApp is unavailable.

Design private PDF delivery separately. Review [Storage access control](https://supabase.com/docs/guides/storage/security/access-control), patient identity verification, uploader permissions, file validation, access expiry, revocation and retention before any upload. Keep real results outside the repository.

**Exit check** — Confirm message encoding in both languages. Demonstrate that a synthetic PDF is inaccessible to unrelated users and after access expires.

## Phase 4 · Audit and release

Repeat the milestone security review. Check privileges, dependencies, secret handling, private caching, logging, backups and restore procedures. Verify accessibility, mobile performance and rollback in a synthetic staging environment. Resolve security findings and obtain explicit privacy, operational and deployment approval before real patient use.
