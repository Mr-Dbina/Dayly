# Philippine pesos, brand and UX

Branch `feat/peso-brand-ux`. Display only: no calculation, stored amount, API route, login code or database schema changed.

## What changed

- **Currency:** every amount is in pesos, formatted by `formatPeso` in `app/src/format.ts`. Calendar cells show whole pesos and shorten large amounts (`₱12.3M`).
- **Brand:** Dayly favicons, iOS home-screen icon, web manifest, theme color, and the logo in the header and on the password screen.
- **Two daily numbers:** the wording now explains the difference.
  - Top card: money still left, divided by the days left ("left for the rest of the month").
  - Income card: the amount left after the plan, divided by all days in the month ("Average over the whole month"). It ignores spending.
- **Calendar:** today is amber, and a legend explains the numbers.
- **Over budget:** shows ₱0 and "Over budget by ₱X" instead of a negative amount.
- **Forms:** thousands separators while typing. The API still receives whole cents. Empty or invalid text keeps the old value.
- **States:** hints for empty lists, a loading message, and an error with "Try again".
- **Accessibility:** lighter gray text (at least 6.3:1), visible focus rings, and everything works by keyboard.

## Files

- `app/App.tsx`, `app/app.json`
- `app/src/`: `Calendar.tsx`, `DaySpending.tsx`, `Logo.tsx` (new), `Plan.tsx`, `Today.tsx`, `controls.tsx`, `format.ts`, `format.test.ts`, `theme.ts`
- `app/public/` (new): `index.html`, `site.webmanifest` and the icons
- `app/assets/`: `logo.png` added, `favicon.png` removed
- `public/brand/` (new): the two source SVG files
- `mockups/hero.html` and one comment in `src/api.rs`: `$` became `₱`

## Good to know

- The header shows the brand icon with the name as light text. The navy letters in `dayly-logo.svg` cannot be read on the dark background.
- Browsers keep old favicons. Do a hard refresh (Ctrl+Shift+R) after the deploy.

## What is left

- Check the live site on Vercel after the merge.
- Check the home-screen icon on a real iPhone.
- The Android and iOS app icons (`app/assets/icon.png` and the `android-icon-*` files) are not the Dayly brand yet.
