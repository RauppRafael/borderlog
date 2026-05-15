# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

BorderLog is a travel day tracker for digital nomads to track time spent in each country for tax residency purposes. It's a full-stack monorepo application with:
- **Backend**: AdonisJS 7.x REST API with MySQL (`apps/backend/`)
- **Frontend**: Nuxt 4.x with Vue 3 and Nuxt UI (`apps/frontend/`)
- **Mobile**: Capacitor 8.x for iOS/Android builds
- **Monorepo**: Turborepo + npm workspaces

## Commands

### Root Level (runs across all apps)
```bash
npm run dev        # Start backend (port 3333) and frontend (port 3000)
npm run build      # Build all apps
npm run test       # Run all tests
npm run lint       # Lint all apps
npm run format     # Format with Prettier
npm run typecheck  # TypeScript checking
```

### Backend (`apps/backend/`)
```bash
npm run dev              # Dev server with HMR
npm run test             # Run Japa tests (unit & functional)
node ace migration:run   # Run database migrations
node ace make:controller # Generate controller
node ace make:model      # Generate model
```

### Frontend (`apps/frontend/`)
```bash
npm run dev              # Dev server
npm run build:capacitor  # Build for mobile (sets CAPACITOR=true)
npx cap sync             # Sync web assets to native projects
```

## Architecture

### Monorepo Structure
```
apps/
├── backend/                    # AdonisJS API (port 3333)
│   ├── app/controllers/        # Route handlers (6 controllers)
│   │   ├── access_token_controller.ts      # Login / logout
│   │   ├── new_account_controller.ts       # Signup
│   │   ├── google_auth_controller.ts       # Google OAuth
│   │   ├── profile_controller.ts           # Authenticated user profile
│   │   ├── location_entries_controller.ts  # CRUD + bulk import for travel entries
│   │   └── summary_controller.ts           # Day calculations per country
│   ├── app/models/
│   │   ├── user.ts             # User with Google OAuth fields, initials getter
│   │   └── location_entry.ts   # Travel entry (countryCode, countryName, city, entryDate)
│   ├── app/transformers/       # JSON response transformers
│   │   ├── user_transformer.ts
│   │   └── location_entry_transformer.ts
│   ├── app/validators/         # VineJS validation schemas
│   │   ├── user.ts             # signupValidator, loginValidator
│   │   └── location_entry.ts   # createEntry, updateEntry, bulkImport, summaryQuery, googleAuth
│   ├── app/middleware/
│   │   ├── auth_middleware.ts               # Require authentication
│   │   ├── silent_auth_middleware.ts         # Optional auth
│   │   ├── container_bindings_middleware.ts  # Bind HttpContext/Logger
│   │   └── force_json_response_middleware.ts # Force Accept: application/json
│   ├── providers/
│   │   └── api_provider.ts     # Custom ApiSerializer (wraps responses in `data` property)
│   ├── database/migrations/    # 4 migrations (users, access_tokens, google_oauth, location_entries)
│   └── start/routes.ts
└── frontend/                   # Nuxt app (port 3000)
    ├── app/pages/
    │   ├── index.vue           # Dashboard: entry form + recent entries + summary
    │   ├── entries.vue         # Full entries list view
    │   └── auth/
    │       ├── login.vue       # Login with guest import option
    │       └── signup.vue      # Signup with guest import option
    ├── app/components/
    │   ├── pickers/            # CountryPicker, CityPicker, DatePicker
    │   ├── entries/            # EntryForm, EntryList, EntryCard
    │   ├── summary/            # Table, PeriodSelector, InsightPopover, ResidencyWarning, DateRangeSlider
    │   ├── layout/             # GuestBanner, UserMenu, InsightsBell
    │   ├── AppLogo.vue
    │   └── TemplateMenu.vue
    ├── app/composables/
    │   ├── useAuth.ts          # Auth state, login/signup/logout, token management
    │   ├── useEntries.ts       # Entry CRUD with guest/auth fallback
    │   ├── useSummary.ts       # Summary fetching + local calculation for guest mode
    │   ├── useGuestStorage.ts  # localStorage CRUD (borderlog_entries key)
    │   └── useInsights.ts      # Tax residency analytics (severity, milestones, return dates)
    ├── app/utils/
    │   └── insights.ts         # computeInsights(), getDatesPerCountry(), CountryInsight type
    ├── app/data/
    │   ├── countries.ts        # 250+ countries with ISO codes, getFlagIcon() helper
    │   └── cities.ts           # Cities indexed by country code
    └── capacitor.config.ts
```

### Core Features
1. **Location Entries**: Single-date entries marking "from this date, I'm in this country"
2. **Day Calculations**: Checkpoint logic - each entry extends until the day before the next entry
3. **Summary Periods**: Last 183d, 365d, calendar years, custom date ranges
4. **Tax Residency Insights**: Per-country severity levels (critical/warning/resident), milestone tracking (7/14/30/60/90 days headroom), return date calculations, future days planning
5. **Guest Mode**: localStorage support with automatic import to account on signup/login

### API Routes
All routes prefixed with `/v1/` (backend is deployed at `api.borderlog.com`). All responses wrapped in a `data` property via custom ApiSerializer.
- **Auth**: `POST /auth/signup`, `/auth/login`, `DELETE /auth/logout` (protected), `POST /auth/google`
- **Entries** (all protected): `GET /entries`, `POST /entries`, `PUT /entries/:id`, `DELETE /entries/:id`, `POST /entries/bulk`
- **Summary** (protected): `GET /summary?period=183d|365d&year=YYYY&from=&to=`
- **Profile** (protected): `GET /account/profile`

### Database
MySQL configured in `apps/backend/config/database.ts`. Environment variables:
- `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DB_NAME`

### Auth System
- API guard (default): Token-based auth via `@adonisjs/auth` access tokens
- Tokens stored in `access_tokens` table, sent as `Authorization: Bearer <token>`
- Frontend stores token in localStorage (`borderlog_auth_token` key)

### Date Handling
- Dates stored as DATE type (YYYY-MM-DD) without timezone
- Backend uses Luxon for date manipulation
- Frontend uses dayjs for display, `@internationalized/date` for picker components
- All dates treated as flat calendar dates to avoid timezone issues

### Guest Mode Flow
1. Unauthenticated users add entries to localStorage (`borderlog_entries` key)
2. Summary calculations run locally via `useSummary.calculateLocalSummary()`
3. On signup/login, entries are imported via `POST /entries/bulk`
4. localStorage is cleared after successful import

## Key Configuration Files

| File | Purpose |
|------|---------|
| `turbo.json` | Monorepo task pipeline and caching |
| `apps/backend/config/database.ts` | MySQL connection |
| `apps/backend/config/auth.ts` | API tokens (default) + session auth guards |
| `apps/backend/providers/api_provider.ts` | Custom ApiSerializer wrapping responses in `data` |
| `apps/frontend/nuxt.config.ts` | Nuxt modules, SSR toggle, API base URL |
| `apps/frontend/app.config.ts` | UI colors: primary='fire', neutral='stone' |
| `apps/frontend/capacitor.config.ts` | Mobile app config (com.borderlog) |
| `apps/frontend/vitest.config.ts` | Frontend test setup with path aliases |

## Tech Stack Reference

- **ORM**: Lucid (AdonisJS) - models use `@column()`, `@belongsTo()`, `@hasMany()`
- **Validation**: VineJS - validators in `app/validators/`
- **UI Components**: Nuxt UI 4.x - `UCard`, `UButton`, `UInput`, `USelectMenu`, `UModal`, `UAlert`
- **Icons**: Lucide (`i-lucide-*`), Circle Flags (`i-circle-flags-*`), Simple Icons (`i-simple-icons-*`)
- **Styling**: Tailwind CSS 4.x
- **Testing**: Japa (backend, `apps/backend/tests/`), Vitest (frontend)
- **Date Libraries**: Luxon (backend), dayjs + @internationalized/date (frontend)

## Type-Safe API (Tuyau)

The frontend consumes backend types via Tuyau (`@tuyau/core`). Types flow end-to-end:
- Backend transformers define response shapes → Tuyau registry auto-generates types → Frontend imports them
- Frontend uses `Data.User` and `Data.LocationEntry` from `@api-starter-kit/backend/data` instead of manually defined interfaces
- API calls use `api.request('route.name', { body, params, query })` with full type inference
- The `useApi()` composable provides the Tuyau client singleton

When adding new endpoints:
1. Create the controller with `serialize()` and transformers
2. Run `node ace build` in the backend to regenerate the registry
3. The frontend types update automatically

## Clean Code Guidelines

### TypeScript
- Never use `as any` or `as unknown` — use proper type guards, narrowing, or correct types
- Never use `!` non-null assertions — handle nullability explicitly
- Minimize `as` type assertions — let types flow naturally from backend to frontend via Tuyau
- Guard array index access (`array[i]` returns `T | undefined`) with `if (!item) continue` or similar
- Use `unknown` for catch blocks (`catch (e: unknown)`) and narrow with `instanceof Error`

### Backend Transformers
- Use `Transformer.transform(array)` for collections (returns `Collection`), never `.map(e => Transformer.transform(e))` (produces loose `Item[]`)
- Format dates explicitly with `toFormat()` in transformers to get `string` types instead of Luxon's `string | null` from `toJSON()`

### Frontend
- Reuse shared utilities (`utils/error.ts`, `utils/date.ts`) instead of duplicating logic
- Use `"primary"` for the theme color in Nuxt UI components (it resolves to the `emerald` color configured in `app.config.ts`)
- All code must pass both `npm run lint` and `npm run typecheck` with zero errors before committing

## Root Cause Fixes
- Never use `as unknown`, `as any`, or `!` non-null assertions to bypass type errors. Fix the root cause in the actual source (transformers, controllers, schemas).
- Before refactoring components that use third-party libraries (date pickers, popovers, menus), read the library docs and verify behavior in browser.

## Simplicity Over Cleverness

Default to the simplest solution that solves the actual problem. Overengineering and hacky workarounds are both failure modes — aim for straightforward code that reads like the obvious approach.

### Avoid overengineering
- Don't add options, flags, or configuration for hypothetical future needs. Add them when a second use case actually appears.
- Don't add error handling, retries, fallbacks, or validation for cases that can't happen. Trust framework guarantees and internal invariants; validate only at system boundaries.
- Don't widen scope: a bug fix is a bug fix. Don't refactor, rename, or "tidy up" surrounding code in the same change.
- Don't add docstrings, comments, or type annotations to code you didn't touch. Comment only where the logic isn't self-evident.

### Avoid hacky workarounds
- Fix root causes, not symptoms. If a type is wrong, fix the transformer/validator — don't cast. If a value is missing, fix where it's produced — don't patch the consumer.
- No `setTimeout`/`nextTick` to "wait for" state that should be handled reactively. No polling where an event exists.
- No copy-pasted logic to avoid touching a shared utility. Extend the utility or factor it properly.
- No feature flags, env toggles, or backwards-compat shims for code that has no external consumers — just change it.
- No silent `try/catch` that swallows errors to make a test or build pass. Surface the error or fix it.
- No duplicated state between composables, stores, and localStorage. Pick one source of truth.

### When you're unsure
- If a change feels like it needs a clever trick, stop and re-read the relevant code — you're likely missing the intended API.
- If a simple problem is taking disproportionate effort, stop and reconsider the approach entirely. Excessive complexity is a signal you're on the wrong path — back up and find a simpler one instead of pushing through.
- If a task seems to require touching many files, confirm the scope with the user before expanding it.
- Prefer deleting code over adding code when both solve the problem.

## Node Version

Requires Node.js >= 24.0.0
