# Pages, dashboard and a simpler look

For older people who are not used to technology: one job per page, plain words. Text is 16px. Boxes are 52px high with 18px text and as wide as their card.

## What changed

- **Menu:** Home, Bills, Add, History and Budget. A sidebar from 1024px wide, a bottom bar with a raised + below that. The page is in the web address, so Back works.
- **Home:** what can be spent today, what was spent and saved (day, week, month, year), money left this month, the next bills, the last things bought. An empty month offers to copy last month.
- **Bills:** "Mark as paid" with "Undo", and an optional due day, picked from the days 1 to 31 in a box that opens. This replaces typing an "Actual" amount; the real amount can still be changed after marking.
- **Month bar:** arrows for the next and previous month. Tapping the month name opens all months of a year.
- **Suggested plan:** the Budget page suggests how much to save (20% of the money in, less when little is left) and adds it as savings. The rule is in `app/src/plan.ts`.
- **Add:** amount, a quick choice (Food, Groceries, Transport, Medicine, Load, Other) and the day.
- **Help for beginners:** one line under each page title, three setup steps on Home, examples in empty boxes, a clear question before deleting, a button back to the current month, and "Show password".
- **Forms:** a Save button instead of saving when leaving a box. Every box has a visible label.
- **Messages:** float at the bottom, move nothing, and close by themselves after 10 seconds.
- **Look:** light, with the colors of the logo. Computers show everything 10% smaller (`zoom` in `app/public/index.html`).
- **API:** `due_day` and `done_on` (the day it was paid, spent or saved) on items, `GET /api/v1/totals`, `can_copy` in the month reply, `POST /api/v1/months/{month}/copy`. The daily math did not change.

## Before deploying

Migrations `0003_due_day` and `0004_done_on` run when the new server starts. After that, the old version refuses to start on the same database. A Vercel preview that shares the live `DATABASE_URL` would do this to the live site, so give previews their own database first. To go back, run the two `.down.sql` files, newest first, and delete versions 3 and 4 from `_sqlx_migrations`.

---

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
