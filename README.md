# Growth Relay

Built for the Measureme Up hackathon, hosted by snap2measure.

A parent takes two quick photos, the SnapMeasure API (from the Snap2Wear developer portal) returns height, chest, waist, inseam, and an estimated clothing size. Growth Relay tracks that data over time on a doorframe-style growth ruler, predicts roughly when the current size will be outgrown, and matches against donation wanted items so outgrown clothes reach the next kid who needs that exact size.

## Stack

Next.js (App Router) with TypeScript, Tailwind CSS, Recharts for the growth-rate chart, Zod for
form validation, and Lucide for icons.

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
