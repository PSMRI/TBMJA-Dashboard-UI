# TBMJA Dashboard UI

Front end for the TB Mukt Janjati Abhiyan screening-camp platform. Implements
**FR-1 (Dashboard)** of the BRD — requirements DB-01 to DB-26.

## Running it

```bash
npm install
npm run dev          # http://localhost:3000
```

To point the dashboard at the programme API, create `.env.local`:

```
NEXT_PUBLIC_API_BASE_URL=https://your-api-host
```

Leave it unset and every screen runs on a local dataset instead. The dashboard
always states which source is on screen — a banner reads either "Live data" or
"Sample data" with the reason it fell back.

> The API must allow this origin with `Access-Control-Allow-Credentials: true`,
> and its session cookie must be `SameSite=None; Secure`, or the browser will
> not attach it to cross-site requests.

## Signing in

Any of these usernames with password `Demo@123` (the password is not checked —
authentication is a backend integration, not yet wired):

| Username | Role | Sees |
|---|---|---|
| `national.admin` | National Admin | All states |
| `state.admin` | State Admin | One state |
| `district.admin` | District Admin | One district |
| `block.admin` | Block/TU Admin | One TB unit |
| `phi.admin` | PHI Admin | One PHI |
| `village.user` | Village User | One village |
| `campteam.lead` | Camp Team Lead | One camp team |

Filters are pre-set to the role's scope and cannot be widened beyond it.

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
    api/          one fetcher per domain — the only files integration touches
    data/         derivations over the local dataset
  store/          redux toolkit slices
  types/          domain types
```

Components never import data modules directly. They read from a Redux slice,
which calls a fetcher in `lib/api/`. Swapping a screen to the live API is a
change to one fetcher, not to the components above it.

## Verification scripts

Each needs the dev server running on port 3101
(`npm run dev -- -p 3101`).

| Script | Checks |
|---|---|
| `node scripts/audit.mjs` | Every tab at 1440/1280/1024 px, across six roles |
| `node scripts/a11y.mjs` | Labels on charts, selects and tables; keyboard focus |
| `node scripts/filter-matrix.mjs` | Every state/district/period combination returns data |
| `node scripts/race.mjs` | Rapid filter changes never leave stale data on screen |
| `node scripts/fr1-day1..4.mjs` | Per-requirement checks for each FR-1 block |
| `node scripts/live-check.mjs` | Whether the live API is reachable and authenticated |

`race.mjs` needs randomised latency to be meaningful:

```bash
NEXT_PUBLIC_LATENCY_CHAOS=1400 npm run dev -- -p 3103
PORT=3103 node scripts/race.mjs
```

## Known gaps

- Authentication, OTP and server-enforced scope are backend work. Role scope is
  applied in the browser today, so it shapes the view but protects nothing.
- Lists page and filter in the browser. Fine at demo scale, not at national
  volumes — server-side paging and virtualisation are needed before real data.
- Masking is applied where data is produced; in production it must happen on
  the server so an unmasked value never reaches the browser.
- The X-ray viewer renders a clearly-watermarked synthetic image. Real DICOM
  plugs into a single pluggable image source.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Redux Toolkit ·
Recharts · Playwright
