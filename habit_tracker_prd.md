# Habit Tracker PWA — Product Requirements Document

## 1. Overview

A single-user, offline-first Progressive Web App (PWA) for tracking 7 weekly habits in under 5 minutes a day. Replaces a spreadsheet-based tracker with a mobile-first app: log habits daily, see streaks and stats on an Insights screen, and run a weekly review ritual — all stored locally on one device, no backend, no login.

**Primary user:** a busy product/design professional with a young family. Priorities: strength training (kettlebells), deep work, sleep, and nutrition. Needs speed and low friction over configurability.

## 2. Goals

- Log all 7 daily habit entries in under 60 seconds.
- Make current progress and streaks visible at a glance (the payoff for logging).
- Run entirely client-side: works offline, installable to a phone home screen, no account required.
- Never lose data silently — local storage must be backed up via export/import.

## 3. Non-Goals (for this version)

- No multi-device sync or cloud storage.
- No multi-user / auth / sharing.
- No push notifications or reminders (may be a future phase).
- No habit customization UI in v1 — the 7 habits are fixed/seeded (editing can be a fast-follow).

## 4. Habit Definitions (seed data)

The app ships with these 7 habits pre-configured. This is the data model source of truth:

| id | Habit | Why it matters | Cadence | Metric type | Weekly target |
|---|---|---|---|---|---|
| `kettlebell` | Kettlebell training (30 min) | Strength is the foundation — it also improves sleep and mood | daily checkbox | boolean | 5 / 7 days |
| `deepwork_done` | Deep-work block (60–90 min) | One protected block beats a day of fragmented attention | daily checkbox | boolean | 5 / 7 days |
| `deepwork_focus` | Deep-work focus rating | Tracks quality, not just completion, of the block above | daily rating | 1–5 (only logged if `deepwork_done` is true) | n/a (avg, informational) |
| `lights_out` | Lights out before 23:00 | Sleep timing matters as much as duration for recovery | daily checkbox | boolean | 5 / 7 days |
| `no_phone` | No phone in bed | Protects sleep onset and gives your brain a real off-switch | daily checkbox | boolean | 7 / 7 days |
| `protein_meals` | 2–3 protein-rich meals | Steady protein supports training recovery and keeps energy stable | daily checkbox | boolean | 5 / 7 days |
| `sleep_quality` | Sleep quality | A quick pulse-check catches fatigue before it becomes burnout | daily rating | 1–5 | n/a (avg, informational) |
| `family_time` | Family / wind-down time | Keeps the whole system sustainable, not just the training | daily checkbox | boolean | 5 / 7 days |

Each habit also carries a **weekly reflection question**, shown on the Weekly Review screen (see §7.4).

## 5. Information Architecture / Screens

Four screens, bottom tab navigation:

1. **Today** (default screen) — log today's entries.
2. **Week** — current week at a glance, edit any day.
3. **Insights** — streaks, stats, calendar (visual spec: see attached `insights.html` mockup).
4. **Review** — weekly reflection ritual.

### 5.1 Today screen
- Date header (defaults to today; user can't log future dates, can back-fill up to 7 days prior).
- One row per habit:
  - Boolean habits → single tap toggle (checkbox/pill style).
  - Rating habits (`deepwork_focus`, `sleep_quality`) → 1–5 tap-to-select scale.
  - `deepwork_focus` only appears/enables once `deepwork_done` is toggled true.
- Optional short note field (single line, per day, not per habit).
- Autosave on every tap — no explicit "Save" button.
- Small progress indicator ("4/7 logged today").

### 5.2 Week screen
- 7-column grid (Mon–Sun), habit rows, same interaction as Today but for any day in the current week.
- Tapping a past day's cell edits that day directly.
- Weekly total row per habit + target, same logic as the spreadsheet version.

### 5.3 Insights screen
Build to match the attached `insights.html` reference exactly in visual language (dark theme, Space Grotesk/Inter/JetBrains Mono, rust/indigo/green accent system, bead-chain streak motif). Replace its placeholder numbers with real computed data:

- **Current Streak** hero card: the single longest **active** streak across all habits right now (see §6 for calculation), labeled with which habit it belongs to.
- **Longest Daily Streak** / **Longest Weekly Streak** side cards: all-time bests, each labeled with the habit that achieved it.
- **Stats banner**: total habit-completions logged this year + monthly sparkline.
- **Three stat tiles**: completion counts for Kettlebell, Deep Work, and Protein Meals (informational; the three habits reused from the mockup — Sleep and Family are visible in the Week/Today views, not tiles).
- **Calendar**: current month, dot on any day with at least one logged habit, distinct marker for days that hit 100% of that day's checkbox habits.

### 5.4 Review screen
- Shown once per week (surface a badge/prompt after Sunday, but user can open anytime).
- Displays weekly totals vs targets (reuse Week screen data).
- Surfaces the reflection question for whichever habit had the worst adherence that week (pull from §4 table).
- Free-text boxes: "What went best?", "One small intention for next week" — stored as a weekly journal entry, viewable in a simple history list.

## 6. Streak & Stats Logic (must be precisely implemented)

- **Daily streak (per boolean habit):** consecutive calendar days where that habit = true, ending today or yesterday (a gap breaks it; today still "in progress" doesn't break yesterday's streak).
- **Weekly streak (per boolean habit):** consecutive completed weeks (Mon–Sun) where that habit's weekly target was met. A week only counts once it's complete (no partial-week credit).
- **Current Streak (hero card):** the single highest active streak value across all habits, comparing daily-streak counts and weekly-streak counts on the same numeric scale is not required — instead, always prefer showing the habit with the most weeks of weekly-target adherence (kettlebell-style habits) since that's the primary anchor; fall back to best active daily streak if no weekly streak is active.
- **Longest Daily/Weekly Streak (all-time):** max historical value per type, recomputed on every new log entry.
- **Rating habits** (`deepwork_focus`, `sleep_quality`) do not have streaks — only rolling averages (7-day, 30-day, year-to-date) shown in Insights.
- All calculations run client-side from the stored log; no server-side aggregation.

## 7. Data Model & Storage

- **Storage:** browser `localStorage` (or `IndexedDB` if the dataset/query pattern benefits — Claude Code's call), fully offline, no network calls at runtime.
- **Schema (conceptual):**
  ```
  DailyEntry {
    date: "YYYY-MM-DD"
    kettlebell: boolean
    deepwork_done: boolean
    deepwork_focus: 1-5 | null
    lights_out: boolean
    no_phone: boolean
    protein_meals: boolean
    sleep_quality: 1-5 | null
    family_time: boolean
    note: string | null
  }
  WeeklyReview {
    weekStart: "YYYY-MM-DD"
    whatSlipped: string
    whatWentWell: string
    intention: string
  }
  ```
- **Backup/restore (required for MVP, not optional):** an Export button that downloads all data as a single JSON file, and an Import button that restores from that file. This is the mitigation for local-only storage risk (cleared cache/browser reinstall = data loss otherwise).
- No PII beyond the user's own habit log; no analytics/tracking calls.

## 8. Platform Requirements

- **PWA:** valid `manifest.json` (name, icons, standalone display mode, theme color matching the dark palette), service worker for offline caching of app shell + assets, installable to iOS/Android home screen.
- **Responsive:** mobile-first (primary use case is phone, logged in spare moments), should also work reasonably on desktop browser.
- **Performance:** must load and be interactive in under ~1s on a repeat visit (cached shell); logging a habit must feel instant (no visible lag between tap and UI update).
- **Accessibility:** visible focus states, sufficient tap target sizes (≥44px), color contrast meeting WCAG AA even within the dark theme.
- **Tech stack:** Claude Code's choice, but should be lightweight (e.g., vanilla JS/HTML/CSS or a minimal framework such as Vite + React). No backend framework needed since there's no server.

## 9. Design Reference

Use the attached `insights.html` file as the binding visual spec for the Insights screen: color tokens (rust/ember for kettlebell, indigo for deep work, green for nutrition, dark navy surfaces), typography (Space Grotesk for numerals/headers, Inter for body, JetBrains Mono for stats/dates), and the bead-chain streak motif. Extend the same visual language to the Today, Week, and Review screens for consistency rather than introducing a new style per screen.

## 10. Success Criteria (MVP done when...)

- All 7 habits can be logged from the Today screen in under 60 seconds total.
- Insights screen shows real, correctly-calculated streaks and stats — not placeholder data.
- App is installable as a PWA and fully functional with no network connection.
- Export produces a JSON file; Import from that file restores identical state.
- No data loss on page refresh or browser restart.

## 11. Open Questions for a Future Phase (explicitly out of scope now)

- Cloud sync across devices.
- Habit editing/customization UI (add/remove/rename habits, change targets).
- Notifications/reminders.
- Multi-year historical trends beyond the current year.

---

**Attachments for Claude Code to reference during implementation:**
- `insights.html` — visual/design spec for the Insights screen (provided separately in this conversation).
- Habit definitions table in §4 is the authoritative data seed — do not invent additional habits.
