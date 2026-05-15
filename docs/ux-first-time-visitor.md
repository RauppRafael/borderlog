# First-time visitor UX — suggestions

A working set of ideas for improving what a brand-new visitor sees on the BorderLog homepage. Captured 2026-04-09.

## What a first-time visitor saw before any of this

- **Desktop**: hero → entry form → two cards with blurred mock data and a small "No entries yet" overlay.
- **Mobile**: hero → two blurred cards. The form was hidden behind the `+` FAB in `BottomBar.vue` with no on-page hint that's where to start.

The blurred mocks were a nice empty-state touch, but the overall page was *passive*: it told you what was missing, not what to do. And the value prop ("avoid accidental tax residency") was buried in `dashboard.heroDesc` body copy that nobody reads.

---

## Suggestions, ranked by impact

### 1. Make the empty state into a single guided "first stop" card *(implemented)*

The page had three competing things (hero, form, two blurred cards). For a brand-new user, collapse them into one card that asks one question: *"Where are you right now?"* — country picker, date defaulted to today, one big "Log my first stop" button. After the first entry, the layout transitions into the current dashboard.

This is the highest-leverage change because it removes every choice except the one they need to make.

**Status**: shipped as `components/onboarding/FirstStop.vue`, gated in `pages/index.vue` on `hasFetchedEntries && entries.length === 0`. New i18n keys live under the `onboarding` namespace in all 15 locale files.

**Possible follow-ups**:
- IP geolocation prefill for the country picker (free service, no auth needed)
- A "skip — I want to import history first" link below the button

### 2. Add a "Try with sample data" button

Most people want to see the dashboard populated *before* they commit data. A button that loads 5–6 realistic guest entries (a year of nomad travel through PT/ES/DE/TH/JP) lets them play with the summary slider, hover the country rows, see the residency warning fire — then a clear "Clear sample data" button to reset.

This sells the product in 10 seconds without asking for any input. It's especially valuable for guest mode since there's zero commitment. Could live as a secondary link under the onboarding card: *"Just exploring? Load sample data instead"*.

### 3. Replace the generic hero with the value prop

`heroTitle: "Track Your Travel Days"` tells a visitor nothing they didn't get from the URL. Try something concrete:

> *"You spent 167 days in Portugal last year. 16 more and you'd owe taxes there."*

Then a tiny 3-step visual: log → update → see status. This is the only place to explain *why* the app exists, and right now it's wasted on a tagline. Note: this only matters for the dashboard view (returning users), not the onboarding view, which already has its own welcome copy.

### 4. Fix the mobile discoverability of the form

On mobile the form lives behind the FAB but there's no signal pointing at it. Two options:

- (a) Pulsing ring on the FAB until first entry exists
- (b) Inline the form (or a "Log where you are" CTA card) above the blurred cards on mobile so it's in the natural reading flow

Right now the FAB icon could be anything. *(Note: with #1 implemented, this matters less for true first-timers — they get the onboarding card. It still applies for users who delete all their entries and end up back at the empty state on mobile.)*

### 5. Rewrite the empty-state overlay copy from passive to imperative

> "No entries yet / Your travel history will appear here"

→

> "Tap the + to log where you are. We'll handle the math."

Tiny change, but the current copy describes an absence; the new copy describes an action. Applies to `entries.noEntries` / `entries.historyAppearsHere` / `summary.addFirstToSee`.

### 6. Post-first-entry nudge

When a user adds their first entry, show an inline next-step card under the summary:

> *"Want to see your full year? Add a few past stops."*

with a quick "Add past entry" button. This bridges the gap between "I added one entry and the dashboard still looks empty-ish" and "now I see the value." Optional secondary CTA: *"Or import a list"* if a bulk-import path exists in the UI.

---

## Things to skip

- **A full multi-step product tour with coach marks.** Heavy to build, easy to dismiss, doesn't survive translation well across the 14 non-English locales.
- **A welcome modal on first visit.** People reflexively close them.

---

## Original recommendation order

If picking sequentially from scratch: **#2 (sample data) + #5 (imperative copy)** are the smallest, both translate cleanly, and together they turn the blurred-mock state from "broken-looking dashboard" into "interactive demo." Then **#1** (now done) as the next iteration.
