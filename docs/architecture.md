# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- **Presentation tier decision:** Implement React 19 pages in `octofit-tracker/frontend/src` that use the shared API client in `src/api/client.ts`. Keep routing and presentation in components; use React Router for the `/activities`, `/teams`, `/leaderboard`, and `/workouts` routes. Render Bootstrap-styled loading, success, empty, and accessible error states for every capability.
- **Logic tier decision:** Implement Express routes under `/api/` in `octofit-tracker/backend/src` and place reusable business behavior in explicit TypeScript service functions. Let routes validate and translate requests, while services perform Mongoose queries and aggregate or calculate domain results. Return deliberate `400`/`404`-range responses for invalid input and missing resources rather than allowing cast or validation errors to become `500` responses.
- **Data tier decision:** Define Mongoose schemas and required validation in `octofit-tracker/backend/src/models`. Persist users, teams, activities, and workouts in MongoDB on port `27017`. Use the shared database configuration rather than hard-coded connection logic and keep seed records idempotent.
- **Activity tracking approach:** Store and validate `user`, `team`, `type`, `minutes`, `points`, and `occurredAt`. POST `/api/activities` will reject missing, malformed, or nonexistent user/team references with a deliberate `4xx` response, calculate a positive points value, add `occurredAt`, and store the submitted user/team/type/minutes. GET `/api/activities` will return the stored activity records.
- **Team management approach:** Store a required team `name`, required `mascot`, and a default-empty `members` array of user ObjectIds. POST `/api/teams` will reject a missing name with `400`; GET `/api/teams` will expose team names, mascots, and member IDs.
- **Leaderboard approach:** Aggregate activity `points` by team, sort totals highest first, and assign a 1-based rank in the response. Each entry will contain `teamName`, `totalPoints`, and `rank`.
- **Workout suggestions approach:** Match the requested email to a seeded user, inspect that user's recent activity or fitness goal, select matching workout records, and order the first suggestion to match the user's focus. Include a human-readable `reason` tied to the matching activity or goal. Return a deliberate `4xx`, such as `404`, when no user matches the email.

## Test plan

### Current red test baseline

- **Data tier:** 4 failed, 1 passed.
  - The four data-contract failures mean Mongoose validation is incomplete: users lack required identity/goal fields, teams lack required name/mascot validation, activities lack required relationships/type/minutes/points/date validation, and workouts lack required focus/minutes/difficulty fields.
  - The passing seed test shows the existing seed/idempotency test can pass while the other model contracts remain incomplete.
- **API:** 4 failed.
  - The activity test means create/list behavior and invalid-reference handling are incomplete.
  - The team test means team creation/validation and member exposure are incomplete.
  - The leaderboard test means team totals are not currently aggregated and ranked.
  - The workout test means the suggestion route does not yet match the user, return a matching focus, or provide a meaningful reason.
- **Frontend:** 15 failed.
  - The three capability and route tests mean activity, team, leaderboard, and workout data are not rendered.
  - The loading-state failures mean the pages do not yet announce loading correctly.
  - The empty-state failures mean each capability lacks a meaningful no-data state.
  - The API-failure failures mean components do not yet expose accessible alerts.
  - The workout-specific failure means the UI does not currently call the per-user suggestions endpoint with Mona's encoded email.

### Smallest safe implementation order

1. **Data models and validation:** add required Mongoose fields, types, defaults, and validation to the data models.
2. **Seed data and idempotency:** complete stable demo fixtures and upsert behavior without clearing unrelated user data or leaving stale demo-team memberships.
3. **Backend services:** implement activity, team, leaderboard, and workout suggestion behavior separately from route handlers.
4. **API routes:** wire the `/api/*` contracts to services and return explicit `4xx` responses for invalid or missing resources.
5. **Frontend API client:** implement shared URL construction and fetch behavior, respecting `VITE_API_BASE_URL` and relative `/api` paths.
6. **React components and UI states:** implement routes and accessible loading, success, empty, and error presentation for all four capabilities.

After each tier implementation, run the smallest relevant contract command before proceeding. This preserves a test-driven bottom-up path from schema to service, route, and UI.

### Commands

- Data-tier tests: `npm run test:data --prefix octofit-tracker/backend`
- API tests: `npm run test:api --prefix octofit-tracker/backend`
- Frontend tests: `npm test --prefix octofit-tracker/frontend`
- Backend build: `npm run build --prefix octofit-tracker/backend`
- Frontend build: `npm run build --prefix octofit-tracker/frontend`
