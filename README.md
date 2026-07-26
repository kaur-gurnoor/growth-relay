# Growth Relay

Built for the Measureme Up hackathon, hosted by snap2measure.

A parent takes two quick photos, the SnapMeasure API (from the Snap2Wear developer portal)
returns height, chest, waist, inseam, and an estimated clothing size. Growth Relay tracks that
data over time on a doorframe-style growth ruler, predicts roughly when the current size will be
outgrown, manages structured records for every child a family is tracking, and runs a full
donation lifecycle, request, automatic matching against donor-listed items, family review and
acceptance, method-specific delivery details, and confirmed receipt, so outgrown clothes reach the
next kid who needs that exact size, with an automated photo-based size check along the way.

## Features

Home, Dashboard, Donations, Scan & Verify, About, and Contact are all reachable from the main
navigation. Child records live inside the Dashboard rather than on a separate page.

**Scan & Verify** is a single unified workspace: pick an existing child from a searchable list or
add a new one inline without leaving the page, see their current sizes and last scan date, then
choose between two equally supported scan methods. Camera mode walks through front, side, and an
optional back photo using the browser's real camera (front and back device cameras both supported,
with a file upload fallback if camera access is denied or unavailable). Upload mode accepts JPG,
PNG, WEBP, or HEIC files (up to three: front and side required, back optional) with drag-and-drop,
silhouette guide illustrations for each angle, per-photo replace and remove controls, and inline
validation for file type, resolution, lighting, and photo composition before anything is submitted.
Both modes feed the same pipeline: SnapMeasure returns the measurements, a mock computer-vision
check cross-references the photos against the size on file, and the scan saves straight to that
child's profile, with the full scan history, thumbnails, and capture method (camera or upload)
visible on the same page.

**Child records** support adding, editing, deleting, searching by name, and filtering by age, with
a full name, age, optional gender, clothing size, shoe size, date added, notes, and an optional
profile photo per child.

The **Donations** page runs the full donation lifecycle across two tabs. **My requests** is where
a parent submits a request with needed items, sizes, notes, a photo, and a private Delivery
Information section (recipient name, address, preferred delivery method, preferred contact
method), editable at any time and never shown publicly. Uploading a photo runs it through an
automated size-estimation function that flags a mismatch against the size typed into the form with
a confidence score, clearly labeled as an estimate. **Donor offers** is a simulated donor-facing
view, list an item a donor has available (sizes, age range, location, photo, notes) and see which
open requests match it. Growth Relay checks new requests and new offers for a strong size match
automatically (clothing size is the hard requirement, shoe size, age range, item-description
overlap, and location all add to the score), and a manual "check for matches" retry covers
anything that matched later. A match starts in a waiting-for-approval state; the family reviews it,
sees a confirmation screen on accept ("delivery information will now be shared"), and only then is
the family's address or the donor's drop-off/pickup details revealed to the other side, scoped to
whichever delivery method the family chose. From there the donor fills in shipping, drop-off, or
pickup details to move the match to in-transit, and the family confirms receipt to close it out.
An impact counter tracks pounds of textile diverted across completed donations.

The **dashboard** shows total children registered, active and completed donation requests, recent
activity across the app, and quick actions, plus a dedicated Donation Activity section grouping
every match into pending, active, and completed columns, and a prominent notification card for
each new match ("Your child has been matched with a donation!") with View Details, Accept, and
Decline actions.

## Stack

Next.js (App Router) with TypeScript, Tailwind CSS, Recharts for the growth-rate chart, Zod for
form validation, and Lucide for icons.

## Data storage

There's no external database or hosting for this project. Children, donation requests, donor
offers, donation matches, and every growth scan (with its photos) are stored in the browser's
IndexedDB, all client-side, all local to the device using the app. That keeps the app deployable
on Vercel with zero extra infrastructure and avoids hosting children's names, ages, addresses, and
photos on a third-party service. The trade-off: records don't sync across devices or browsers,
each one has its own local copy, and there's no real login system separating one family's data
from another's.

This is also why donor offers are a simulated, same-browser view rather than a real second set of
user accounts: "Donor offers" is a tab on the Donations page, not a separate login. A real
multi-device, multi-user launch, actual donor accounts on their own devices, live sync between a
family and a donor, would need a real backend with authentication and access rules (something like
Supabase), which this build intentionally leaves out in favor of staying zero-infrastructure and
deployable with nothing but `vercel deploy`.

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
PHOTO_QUALITY_API_KEY=your_photo_quality_api_key_here
PHOTO_QUALITY_API_URL=https://your-photo-quality-provider.example.com/v1/check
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
computer-vision provider is chosen. Uploaded scans that include a back photo pass a higher
`additionalPhotoCount` into this function, which nudges the mock confidence score up slightly to
reflect the extra angle, the same adjustment a real model would be expected to make.

## Swapping in a real photo quality check

Uploaded photos run through `lib/image.ts`'s `validateScanPhoto`, which chains a file-type and
size check, a decode and compression step, a minimum-dimension check, a real pixel-sampling
lighting check (rejects photos that are too dark or blown out), and a photo composition check
(blur, framing, pose) that's currently mocked with `getMockPhotoComposition`. `getLivePhotoComposition`
is ready to swap in once a real pose/blur-detection provider is wired up via
`PHOTO_QUALITY_API_KEY`/`PHOTO_QUALITY_API_URL`, following the same mock-then-live pattern used for
SnapMeasure and the size-vision API.

## Security and validation notes

Uploaded photos are checked for file type (JPEG, PNG, WEBP, HEIC), size (5MB max), and minimum
dimensions before they're compressed and stored. Scan uploads additionally run a lighting check
and a photo composition check before they're accepted, with a clear error and a "try another
photo" option on failure rather than a silent pass-through. Every form is validated with Zod, both
for required fields and for length limits, and user-entered text is stripped of HTML before it's
sanitized further by React's own escaping. Submit and analyze buttons lock during a request to
prevent duplicate submissions from a double click or slow network.

A family's delivery address is never rendered anywhere in the UI until a match on that request has
been accepted, and a donor's drop-off or pickup details stay hidden the same way, this is enforced
in the modal components themselves (`AcceptDonationModal`, `FulfillmentFormModal`), not just by
hiding a link. Declining a match, or deleting a request or offer, releases the reservation so the
other side isn't left dangling. There's no login system in this build, so there's no per-user
access boundary, all data in a given browser, family requests and simulated donor offers alike, is
visible to whoever is using that browser.

## Deploying

```
vercel deploy
```

Or connect the GitHub repo through Vercel's Git integration. No configuration is required beyond
setting the environment variables above in the Vercel project settings.

## Project structure

`app/` holds the routes: the landing page, dashboard (which now also covers child records and
donation activity), donations (requests and donor offers), scan and verify, about, contact, plus a
custom 404 and loading states for every route. `components/` holds shared UI (buttons, cards,
badges, the toast notification system, the camera capture component, the photo upload card and
silhouette guide used by upload-mode scans, the doorframe ruler, form modals, the child detail
panel, the delivery-information fields shared by the request form and the standalone edit modal,
the donor offer form, and the accept/decline and fulfillment modals that drive the match
lifecycle). `components/ui/` holds the smaller design-system primitives. `lib/` holds the
SnapMeasure integration, the size-estimation integration, the IndexedDB data layer (children,
scans, donation requests, donor offers, and donation matches), Zod validation schemas, image
compression and quality checks (file type, dimensions, lighting, and photo composition), the
clothing-size lookup table, growth-rate and outgrow-prediction math, the donation matching engine
and match-lifecycle helpers, and the shared status label/tone lookups used across the dashboard and
donations page.
