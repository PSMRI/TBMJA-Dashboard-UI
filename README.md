# TBMJA Dashboard UI

Front end for the TB Mukt Janjati Abhiyan screening-camp platform. Implements
**FR-1 (Dashboard)** of the BRD — requirements DB-01 to DB-26.

## Running it

```bash
npm install
npm run dev          # http://localhost:3000
```

Copy `.env.example` to `.env.local`. Every screen reads the programme API and
signing in uses the real login service; there is no sample-data mode.

```dotenv
NEXT_PUBLIC_API_BASE_URL=/tbmja-api
NEXT_PUBLIC_AUTH_BASE_URL=/common-api
BACKEND_PROXY_TARGET=https://uatstoptb.piramalswasthya.org
NEXT_PUBLIC_NGROK_SKIP_WARNING=true
```

Restart the dev server after changing these values; public environment variables
are compiled into production builds. `NEXT_PUBLIC_API_BASE_URL` is the server
origin or path prefix, without `/api`. Without it the dashboard has nothing to
call and every screen shows its error state. A failed request never falls back
to sample data. The signed-in user's token comes from the login service and is
sent in the Java API's `Jwttoken` header; the browser also sends its HttpOnly
sign-in cookie. Request failures are available through the filter bar's tooltip
and an accessible, visually hidden alert.

For cross-origin requests, Java must allow the frontend origin and credentials.
When the ngrok warning header is enabled, allow `ngrok-skip-browser-warning` in
the CORS preflight too, together with `Jwttoken`. Never put secrets in `NEXT_PUBLIC_` variables.

## Filters API

The reusable path is `ProgrammeFilters → useProgrammeFilters → filtersApi →
baseQuery → Java`. `FilterBar` is now a props-only view; it has no Redux, API,
configuration or sample-data imports. `Select` preserves the original dropdown
styling. The existing filters, labels, breadcrumb, custom-date controls and spacing
are retained; there is no search row, integration notice or additional status panel.

`baseApi` provides one RTK Query cache/middleware; feature endpoint modules use
`baseApi.injectEndpoints`. Paths live with their endpoint definitions so adding a
feature does not require editing shared configuration. New APIs reuse the shared
transport and store registration. `useProgrammeQuery` centralizes the current
geography/date parameters, session cache identity and validation for feature hooks.

Shared boundaries are kept separate:

- `lib/api/config.ts` owns HTTP configuration, while `lib/api/queryParams.ts`
  contains transport query types only. They contain no geography hierarchy,
  camp-status conversion or programme date presets.
- `lib/programme/config.ts` owns source mode and the programme start date.
  `lib/programme/queryParams.ts` maps programme filters into Java parameters.
  `lib/programme/geography.ts` defines the hierarchy once for requests,
  suggestions, adapters and dependent Redux selection resets.
- `types/filters.ts` owns `SelectedGeography`; Redux does not depend on an API
  response contract to describe its selected values.
- Feature hooks call `useProgrammeQuery()`. The shared hook checks session
  readiness and filter validation before a request is sent.
- Reach counts and village interactions use stable geography levels rather
  than display labels. The existing labels, markup and styling are retained.

For a future module, add its contracts/adapters and injected endpoint module,
then connect its feature hook to the existing view. Reuse the transport and store
registration. Reuse programme query mapping only when that endpoint accepts the
same programme filters; keep other endpoint-specific parameters in that module.

- Requests use the report's `/api/filters` path. The shared mapper converts
  `block` to `tu` and `phi` to `facility`, omits "All …" values, and serializes
  camp statuses as uppercase codes such as `NOT_CONDUCTED`.
- Last 7 days and This month use real date ranges in `Asia/Kolkata`. This cycle
  leaves dates to the API default. Since launch
  requires `NEXT_PUBLIC_PROGRAMME_START_DATE=YYYY-MM-DD`; it does not invent a
  programme start date. Invalid custom ranges are not sent.
- Higher-level changes clear child selections. The response's `applied` IDs
  reconcile server-resolved parents/defaults into Redux. Only the current query's
  response populates the controls; requests/cache entries are keyed by filters
  and the signed-in user identifier. The identifier is not sent to Java.
- Loading disables geography selection without changing the layout. Invalid
  response contracts and API failures do not fall back to sample options. No auth
  bypass is implemented.

The report documents `applied`, `names`, `period` and `dataAsOf`, but truncates
1,070 lines of the filter response, including the dropdown lists. The adapter
currently accepts named lists under `options` or at the response root:
`states`, `districts`, `tus`, `facilities`, `villages`, `teams` (singular Java
level keys are also accepted). Entries must contain `id` and `name`; numeric IDs
are normalized to strings. Unknown structures fail visibly instead of silently
producing empty dropdowns; duplicate IDs are rejected after normalization. These
option-list layouts are compatibility assumptions
and still require confirmation against the full live response. The committed test
fixture is a contract fixture, not a captured production response.

## Geography APIs

| Method | Endpoint | Integration |
|---|---|---|
| GET | `/api/filters/suggest` | Query hook available; no new search widget |
| GET | `/api/dashboard/geo` | Existing compact programme-reach strip |
| GET | `/api/dashboard/geo/list` | Paginated query hook available; no new list panel |
| GET | `/api/dashboard/geo/list?format=csv` | Export mutation available; no added export button |
| GET | `/api/access/geo-options` | Query hook available; no administration panel added |

Suggestions send only parent geography IDs. Location list pages are one-based;
the adapter normalizes IDs without navigating to backend-supplied URLs. CSV uses
the same scope, level and status as the list, adds `format=csv`, omits pagination,
requests `text/csv` and rejects HTML/JSON masquerading as a file. The mutation
returns text rather than storing a Blob in Redux.

The administration endpoint keeps its documented 404 as an error; there is no
fallback to the public filter endpoint. The report contains no successful admin
response: its adapter supports named option lists like the filter adapter, pending
confirmation of the Java success contract.

`GeographyPanel` renders the original inline reach strip. `useProgrammeGeography`
supplies the API counts. Loading/error values are shown as unavailable rather
than replaced with made-up counts. The
original Villages click still opens `/villages`; other totals have no new actions.
The geo response does not supply the original stale-team count, so that optional
value is omitted in API mode rather than relabeling a different metric. Other
geography controls and all authentication APIs are unchanged.

## Shared JWT header

`lib/api/authToken.ts` owns the browser token source. The only token is the one
the login service returned; it is held in memory and never compiled into the
bundle. Never put secrets in `NEXT_PUBLIC_` variables.

`lib/api/headers.ts` applies `Jwttoken: <token>` without a Bearer prefix.
`baseQuery`, the legacy `apiGet`, and the optional legacy outcomes request all use
that helper. CSV requests keep their `Accept: text/csv` header. The current token
is read for every request rather than captured when endpoints are created.

When Java login is implemented, use the actual response token field:

```ts
import { setApiToken } from "@/lib/api/authToken";
import { baseApi } from "@/lib/api/baseApi";

setApiToken(tokenFromLoginResponse);
dispatch(baseApi.util.resetApiState());
```

The login token overrides the temporary value without a rebuild. On logout,
call `setApiToken(null)` and reset the API cache; clearing the token does not
restore the temporary bootstrap. The override is held in browser memory and
clears on reload; login/session restoration remains future authentication work.
The provider does not supply tokens during SSR or allow a shared server login
token. Future authenticated server requests need request-specific credentials.

The Java CORS policy must allow the `Jwttoken` request header, as well as the
frontend origin and any other requested headers. Passing a JWT does not bypass
CORS, renew an expired token, or validate its signature in the frontend.

## Camps and dashboard APIs

All eleven requested endpoints use the same browser-to-Java `baseQuery`, cache,
credentials, session partition and programme query mapper as geography. Their
endpoint definitions, contracts and adapters live in `campsApi`/`dashboardApi`
and matching `contracts`/`adapters` files. No additional store registration is needed.

| Endpoint | Existing consumer |
|---|---|
| `/api/camps` | Villages list; Overview camp counts |
| `/api/dashboard/village-summary` | Camp summary after selecting a village |
| `/api/dashboard/indicators` | Overview indicator actuals; FC-SDS table by workbook code |
| `/api/dashboard/outcomes` | Overview KPI cards, funnel and supported benchmarks |
| `/api/dashboard/matrix` | Screening demographic matrix |
| `/api/dashboard/unscreened` | Screening breakdown and Overview enumeration denominator |
| `/api/dashboard/registrations` | Typed query hook available; no dedicated existing view |
| `/api/dashboard/households` | Typed query hook available; no dedicated existing view |
| `/api/dashboard/coverage` | Typed combined query hook available; no added view |
| `/api/dashboard/weekly` | Existing weekly screened line and screened sparkline |
| `/api/dashboard/analysis` | Existing Overview coverage denominator if enumeration is unavailable |

Feature hooks read the API only. Only data for the current parameters is
rendered; old selections cannot populate a new selection. Required-query errors
use the screens' existing failure states. Secondary Overview failures leave their
values unavailable, with the error in the existing page container's tooltip.

The UI layout, classes, labels, chart containers and controls are retained. Numeric
formatters and affected views accept `null` and display `—`; unavailable values
are not converted into zeros or filled from sample measurements. In particular:

- Camp `people`/`peopleSeen` are not screened counts. Repeated camps are grouped
  by village and team names are deduplicated. Unselected village rows have unknown
  screening/coverage until a village summary supplies those measures. There are no
  per-row summary requests. Global camp/village totals are not interchanged.
- Null microplanning estimates and planned days remain unknown. Camp-summary
  percentages and plan variance do not divide by a missing estimate.
- CXR/Truenat completion use their eligible denominators. Registration totals are
  kept separate from enumerated population. The API's diagnostic-test field is
  not relabeled as sputum collected in the funnel.
- Matrix rows retain reported percentages, including null percentages. Pregnancy
  is an overlapping subgroup and is excluded from derived totals. Discrepancies
  between independent endpoints use the existing data-quality display.
- The report's weekly response supplies only `d` and `main`. CXR/presumptive
  series and other sparklines stay unavailable; no synthetic weekly shares are
  applied. Returned SVG is ignored and never inserted into the page.
- Analysis diagnostic-pathway slices are not presented as the differently defined
  diagnostic-route rings. Unsupported exclusive partitions, area performance,
  targets and previous-period comparisons remain unavailable.
- The existing FC-SDS view is explicitly Q4 2026. Quarterly actuals are populated
  only for a 1 October–date range within that quarter. Other selected ranges are
  not silently labeled as Q4 actuals. The API does not supply scoped quarterly
  targets, monthly splits or disaggregation: those values remain unavailable.
  Indicator availability is respected, and absent indicators do not become zero.

The report truncates camps, village summary, indicators, matrix and analysis.
Tests use the visible fields and explicitly identified partial/compatibility
fixtures, not a captured full backend response. Nonempty registration/household
row layouts and unscreened-reason layouts are not fully documented. The adapters
validate known consumed fields and retain unconsumed row objects without claiming
a complete row contract. Live verification remains outstanding; tests make no
network requests and no browser testing is performed.

## Signing in

Sign in with a real account from the Stop TB login service (`NEXT_PUBLIC_AUTH_BASE_URL`).
The server resolves the user's role and scope; the browser only reflects it.

## What is built

| Tab | Requirements |
|---|---|
| Overview | DB-01 to DB-08 — six nested filters, Active/Inactive counts, clickable KPIs |
| Villages | DB-09 to DB-18 — village list, camp summary, planned vs actual |
| Screening | DB-19 to DB-23 — screened matrix, overlap rule, unscreened reasons |
| Beneficiaries | DB-24 to DB-26 — list, full profile, X-ray viewer, provenance |
| Needs action · Cascade · FCSDS · Teams | Programme reporting, incl. all 33 FC-SDS indicators |

## Project layout

```
src/
  app/            routes (auth, portal)
  components/     shared ui, charts, panels
  features/       one folder per screen
  lib/
    api/          shared RTK Query transport, endpoint modules, contracts/adapters
    programme/    programme configuration, filter mapping and geography hierarchy
    data/         derivations over the local dataset
  store/          redux toolkit slices
  types/          domain types
```

Feature hooks read geography, camp and dashboard API data using generated
RTK Query hooks and keep selected values in the existing filters slice.

## Verification scripts

The API-layer tests run without a browser, dev server or network connection:

```bash
npm run test:api  # Node >=22.15; API contracts, cache/errors, CSV and original UI markup
```

`tests/fixtures/original-ui.json` captures the filter bar and compact reach strip
markup; regression tests compare national, district and village filter states
against it. The test runner preloads the existing Recharts dependency
to avoid a Node 22 CommonJS loader interop issue. These checks do not launch a browser.

The browser scripts below are manual and need a dev server on port 3101
(`npm run dev -- -p 3101`) and a real sign-in; some still log in with the retired
sample accounts and need updating before they can run.

| Script | Checks |
|---|---|
| `node scripts/audit.mjs` | Every tab at 1440/1280/1024 px, across six roles |
| `node scripts/a11y.mjs` | Labels on charts, selects and tables; keyboard focus |
| `node scripts/filter-matrix.mjs` | Every state/district/period combination returns data |
| `node scripts/fr1-day1..4.mjs` | Per-requirement checks for each FR-1 block |
| `node scripts/live-check.mjs` | Whether the live API is reachable and authenticated |

## Known gaps

- Authentication, OTP and server-enforced scope are backend work. Role scope is
  applied in the browser today, so it shapes the view but protects nothing.
- Lists page and filter in the browser. Fine at small scale, not at national
  volumes — server-side paging and virtualisation are needed before real data.
- Masking is applied where data is produced; in production it must happen on
  the server so an unmasked value never reaches the browser.
- The X-ray viewer renders a clearly-watermarked synthetic image. Real DICOM
  plugs into a single pluggable image source.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Redux Toolkit ·
Recharts · Playwright
