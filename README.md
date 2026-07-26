# Growth Relay

Built for the Measureme Up hackathon, hosted by snap2measure.

A parent takes two quick photos, the SnapMeasure API (from the Snap2Wear developer portal)
returns height, chest, waist, inseam, and an estimated clothing size. Growth Relay tracks that
data over time on a doorframe-style growth ruler, predicts roughly when the current size will
be outgrown, and matches outgrown clothes to other families or donation drives that need that
exact size right now.

## Stack

Next.js (App Router) with TypeScript, Tailwind CSS, Recharts for the growth-rate chart. No
database: scans and donation matches are stored in the browser's `localStorage` for the demo.

## Running locally

```
npm install
npm run dev
```

Open `http://localhost:3000`.

## Environment variables

Copy `.env.example` to `.env.local` and fill in the real values before going live with the
SnapMeasure API:

```
SNAPMEASURE_API_KEY=your_snap2wear_api_key_here
SNAPMEASURE_API_URL=https://api.snap2wear.dev/v1/measurements
NEXT_PUBLIC_SITE_URL=https://your-deployment.vercel.app
```

None of these are committed to the repo. `SNAPMEASURE_API_KEY` and `SNAPMEASURE_API_URL` are
read only on the server, inside `app/api/scan/route.ts`, and never reach the browser.

## Swapping in the real SnapMeasure API

`lib/snapmeasure.ts` exports two functions with the same shape: `getMockMeasurements`, used by
default, and `getLiveMeasurements`, which calls the real SnapMeasure endpoint with the exact
request and response contract from the Snap2Wear developer portal. `getMeasurements` is the one
function the rest of the app calls, and today it just returns `getMockMeasurements(...)`. Going
live is a one-line change: swap that return value to `getLiveMeasurements(...)` once the real
endpoint, auth header format, and response schema are confirmed against the portal's API
documentation. The free tier only allows two trial calls per account, which is why the mock
function exists in the first place.

## Deploying

```
vercel deploy
```

Or connect the GitHub repo through Vercel's Git integration. No configuration is required beyond
setting the three environment variables above in the Vercel project settings.

## Project structure

`app/` holds the routes: the landing page, the scan flow, the growth timeline, and the donation
matching screen, plus a custom 404 and loading states. `components/` holds the shared Doorframe
ruler, the thread motif used on the donation screen, and the impact counter. `lib/` holds the
SnapMeasure integration, the clothing-size lookup table, growth-rate and outgrow-prediction math,
the mock donation-matching dataset, and the `localStorage` persistence helpers.
