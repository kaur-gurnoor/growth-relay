# Growth Relay

Built for the Measureme Up hackathon, hosted by snap2measure.

A parent takes two quick photos, the SnapMeasure API (from the Snap2Wear developer portal)
returns height, chest, waist, inseam, and an estimated clothing size. Growth Relay tracks that
data over time on a doorframe-style growth ruler, predicts roughly when the current size will be
outgrown, manages structured records for every child a family is tracking, and runs a full
donation request portal that matches outgrown clothes to other families or donation drives that
need that exact size right now, with an automated photo-based size check along the way.

## Features

Home, Dashboard, Child Records, Donation Requests, Scan & Verify, About, and Contact are all
reachable from the main navigation.

**Scan & Verify** is a single unified workspace: pick an existing child from a searchable list or
add a new one inline without leaving the page, see their current sizes and last scan date, then
capture two photos through the browser's real camera (front and back cameras both supported, with
a file upload fallback if camera access is denied or unavailable). SnapMeasure returns the
measurements, a mock computer-vision check cross-references the photo against the size on file,
and the scan saves straight to that child's profile, with the full scan history, thumbnails
included, visible on the same page.

**Child records** support adding, editing, deleting, searching by name, and filtering by age, with
a full name, age, optional gender, clothing size, shoe size, date added, notes, and an optional
profile photo per child.

The **donation request portal** lets a parent submit a request with needed items, sizes, notes,
and a photo. Uploading a photo runs it through an automated size-estimation function that compares
against the size typed into the form, flags a mismatch, and shows a confidence score, clearly
labeled as an estimate rather than a substitute for measuring. Requests can be matched against a
sample donation-drive dataset and tracked through pending, matched, and fulfilled states, with a
running impact counter for pounds of textile diverted.

The **dashboard** shows total children registered, active and completed donation requests, recent
activity across the app, and quick actions.

## Stack

Next.js (App Router) with TypeScript, Tailwind CSS, Recharts for the growth-rate chart, Zod for
form validation, and Lucide for icons.

## Data storage

There's no external database or hosting for this project. Children, donation requests, and every
growth scan (with its photo) are stored in the browser's IndexedDB, all client-side, all local to
the device using the app. That keeps the app
deployable on Vercel with zero extra infrastructure and avoids hosting children's names, ages, and
photos on a third-party service. The trade-off: records don't sync across devices or browsers,
each one has its own local copy. A real multi-device launch would need a real backend with user
accounts to scope access properly.

## Running locally

```
npm install
npm run dev
```

Open `http://localhost:3000`. The camera capture flow needs either `localhost` or HTTPS to access
the webcam, both of which work out of the box in local dev and on Vercel.

## Environment variables

Copy `.env.example` to `.env.local` and fill in the real values before going live with either
external API:

```
SNAPMEASURE_API_KEY=your_snap2wear_api_key_here
SNAPMEASURE_API_URL=https://api.snap2wear.dev/v1/measurements
SIZE_VISION_API_KEY=your_size_vision_api_key_here
SIZE_VISION_API_URL=https://your-cv-provider.example.com/v1/estimate-size
NEXT_PUBLIC_SITE_URL=https://your-deployment.vercel.app
```

None of these are committed to the repo. The API keys are read only on the server and never reach
the browser.

## Swapping in the real SnapMeasure API

`lib/snapmeasure.ts` exports two functions with the same shape: `getMockMeasurements`, used by
default, and `getLiveMeasurements`, which calls the real SnapMeasure endpoint. `getMeasurements` is
the one function the rest of the app calls, and today it just returns `getMockMeasurements(...)`.
Going live is a one-line change: swap that return value to `getLiveMeasurements(...)` once the
real endpoint, auth header format, and response schema are confirmed against the Snap2Wear
developer portal's documentation. The free tier only allows two trial calls per account, which is
why the mock function exists in the first place.

## Swapping in a real computer-vision size model

`lib/sizeEstimate.ts` follows the same pattern: `getMockSizeEstimate` is a placeholder that's used
by default, and `getLiveSizeEstimate` calls out to a real vision API using
`SIZE_VISION_API_KEY`/`SIZE_VISION_API_URL`. `estimateSizeFromPhoto` is the single function the
rest of the app calls, wired to the mock today. Point it at `getLiveSizeEstimate` once a real
computer-vision provider is chosen.

## Security and validation notes

Uploaded photos are checked for file type (JPEG, PNG, WEBP only), size (5MB max), and minimum
dimensions before they're compressed and stored. Every form is validated with Zod, both for
required fields and for length limits, and user-entered text is stripped of HTML before it's
sanitized further by React's own escaping. Submit buttons lock during a request to prevent
duplicate submissions from a double click or slow network. There's no login system in this build,
so there's no per-user access boundary, all data in a given browser is visible to whoever is using
that browser.

## Deploying

```
vercel deploy
```

Or connect the GitHub repo through Vercel's Git integration. No configuration is required beyond
setting the environment variables above in the Vercel project settings.

## Project structure

`app/` holds the routes: the landing page, dashboard, child records, donation requests, scan and
verify, about, contact, plus a custom 404 and loading states for every route. `components/` holds
shared UI (buttons, cards, badges, the toast notification system, the camera capture component,
the doorframe ruler, form modals). `components/ui/` holds the smaller design-system primitives.
`lib/` holds the SnapMeasure integration, the size-estimation integration, the IndexedDB data
layer, Zod validation schemas, image compression and quality checks, the clothing-size lookup
table, growth-rate and outgrow-prediction math, and the mock donation-matching dataset.
