# Natural clinical design

**Phase 0 approved** · The palette, type pairing and logical spacing conventions are settled. Review layouts and theme implementation before building screens.

A patient arriving from a chat should quickly find the test, its cost, the preparation required and the next available action. Use the precision of a printed laboratory request form with comfortable mobile spacing. Give preparation instructions the same visual priority as the appointment time.

## Color by purpose

These CSS custom properties describe the design contract. They are documentation only. Map them to [Tailwind theme variables](https://tailwindcss.com/docs/theme) after implementation approval. Components should consume roles so that changing themes never requires swapping individual hex values.

```css
:root {
  color-scheme: light;
  --canvas: #F8FAFC;
  --surface: #FFFFFF;
  --surface-raised: #FFFFFF;
  --border: #E2E8F0;
  --text: #0F172A;
  --text-secondary: #475569;
  --action: #0F766E;
  --action-hover: #115E59;
  --on-action: #FFFFFF;
  --accent-wash: #F0FDFA;
  --accent-fill: #CCFBF1;
  --focus: var(--action);
  --control-border: var(--text-secondary);
  --confirmed-text: #15803D;
  --confirmed-bg: #DCFCE7;
  --pending-text: #B45309;
  --pending-bg: #FEF3C7;
  --cancelled-text: #B91C1C;
  --cancelled-bg: #FEE2E2;
}

:root[data-theme="dark"] {
  color-scheme: dark;
  --canvas: #0B1120;
  --surface: #111827;
  --surface-raised: #1E293B;
  --border: #334155;
  --text: #F8FAFC;
  --text-secondary: #94A3B8;
  --action: #14B8A6;
  --action-hover: #2DD4BF;
  --on-action: #042F2E;
  --accent-wash: #134E4A;
  --accent-fill: #134E4A;
  --confirmed-text: #4ADE80;
  --confirmed-bg: #052E16;
  --pending-text: #FBBF24;
  --pending-bg: #451A03;
  --cancelled-text: #F87171;
  --cancelled-bg: #450A0A;
}
```

Use primary text on accent surfaces. In dark mode, teal lettering on the teal wash only reaches 3.81:1. Reserve hairline borders for decoration and grouping. Use the stronger control border where a boundary identifies an input. Show a visible offset focus ring on surrounding neutral surfaces. Use a contrasting gap around filled controls.

### Contrast checks

Calculated for opaque sRGB pairs, rounded here for display. Meet [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) of at least 4.5:1 for normal text and 3:1 for large text. Aim higher for extended reading. [Meaningful controls and indicators](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) need at least 3:1 against adjacent colors.

| Foreground on background | Light | Dark |
| --- | ---: | ---: |
| Primary text on canvas | 17.06:1 | 18.00:1 |
| Action label on action | 5.47:1 | 5.81:1 |
| Action label on hover | 7.58:1 | 7.77:1 |
| Confirmed or ready | 4.57:1 | 8.55:1 |
| Pending | 4.51:1 | 8.97:1 |
| Cancelled or alert | 5.30:1 | 5.84:1 |

Keep badge colors opaque, especially light pending and confirmed. Pair each status with text and an optional meaningful icon. Never use a dot alone. A passing palette does not certify the rendered UI. Check actual states, text over backgrounds and focus visibility again in the browser.

## Type and rhythm

- Use **IBM Plex Sans Arabic** for Arabic and **IBM Plex Sans** for English. Test both with long names, Arabic marks, English abbreviations and EGP amounts.
- Suggested starting sizes in rem at a 16px base are 1.75 for a page title, 1.25 for a section, 1 for body and form controls and 0.875 for supporting labels. Use body size or larger for preparation, errors and prices. Start at 1.75 line height in Arabic and 1.5 in English. Never track Arabic letters apart or clip marks.
- Start with a 4px spacing unit, 16px mobile gutters, 8px between related lines and 24px between groups. Prefer whitespace and a fine separator to nested boxes. Reserve elevation for a surface floating above the page, such as a slot picker.
- Give every touch action at least **44 × 44 CSS pixels**, including the language options, theme switch and dismiss controls. Keep visible labels, keyboard focus and appropriate accessible names.

## Direction, language and themes

1. Default to Arabic, `lang="ar" dir="rtl"`. English uses `lang="en" dir="ltr"`. Update the root attributes, translated copy, validation, date and price formatting, and confirmation message together. Use locale-aware formatting for Egyptian Arabic and English, EGP and Africa/Cairo time.
2. Keep an accessible **AR / EN** control visible in the header. Announce the active language and preserve the current screen, selections and entered information. Use language metadata for mixed text and isolate Latin test codes, prices and phone numbers with bidirectional markup where needed.
3. Use `margin-inline`, `padding-inline`, `inset-inline-start`, `inset-inline-end` and `text-align: start`. Tailwind equivalents include `ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start` and `text-end`. For Tailwind offsets, use `inset-s-*` and `inset-e-*`. [Tailwind deprecated start-* and end-*](https://tailwindcss.com/blog/tailwindcss-v4-3). Avoid physical horizontal utilities. Mirror back and forward arrows while keeping symbols such as search and clock unchanged.
4. Resolve theme before first paint. A saved explicit choice wins, followed by system preference, then light when neither is available. Follow system changes only until an explicit choice exists. Label the toggle with its action and expose its state. The token example illustrates resolved colors only. Choose a [first-paint strategy](https://tailwindcss.com/docs/dark-mode) after reviewing persistence, script policy and hydration.
5. Check cold loads, reloads and navigation in both directions and themes. Test blocked storage, slow fonts, keyboard-only use, reduced motion, 200% zoom, long bilingual content and 320px-wide screens. A sticky action must never cover a field or error.

## Component guidance

| Surface | Patient or staff task | Design direction |
| --- | --- | --- |
| Home | Find a test or start booking | Lead with a useful action, working hours and location. Keep WhatsApp recognizable and secondary. Avoid a promotional hero. |
| Catalog | Compare costs and requirements | Align names to the inline start and prices to the inline end. Let long names wrap. Put preparation and home eligibility below the name. Explain empty results in the active language. |
| Selection | Understand what can be booked together | Show each selected test and a clear total. If one item prevents home collection, identify it and offer a way to change the selection. |
| Slots and details | Complete a visit request | Show visit type, local date and time, availability and field-level errors. Explain why an address is needed only for home collection. Preserve valid input on retry. |
| Review | Catch a mistake before submitting | Repeat preparation for each test above the final action. Flag missing guidance for follow-up. Never invent fasting hours. Provide direct edit actions. |
| Receipt | Understand what happens next | Distinguish a received request from a confirmed slot. Offer a localized WhatsApp button only after success. |
| Dashboard | Find a booking and act within a role | Use clear headings and text statuses. Keep time, visit type and the authorized next action easy to scan. Minimize visible patient information. |

Suggested copy pairs include **احجز تحليلًا** / **Book a test**, **تعليمات التحضير** / **Preparation**, and **تم استلام طلبك** / **Request received**. Review clinical wording with the lab before real use.

Avoid purple-to-cyan gradients, neon, decorative glass, repeated card grids, emoji icons and unsupported claims. Use quiet transitions only to explain an action or change of state.
