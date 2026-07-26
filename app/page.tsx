import Link from "next/link";
import Doorframe from "@/components/Doorframe";

const SAMPLE_TICKS = [
  { id: "s1", label: "Mar 2024", heightCm: 96.2, detail: "3T" },
  { id: "s2", label: "Sep 2024", heightCm: 101.8, detail: "4T" },
  { id: "s3", label: "Mar 2025", heightCm: 107.4, detail: "5T" },
  { id: "s4", label: "Sep 2025", heightCm: 112.9, detail: "6" },
  { id: "s5", label: "Mar 2026", heightCm: 118.1, detail: "6", emphasis: "milestone" as const },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-12 sm:py-16">
      <section className="flex flex-col-reverse items-center gap-10 sm:flex-row sm:items-start sm:gap-14">
        <div className="flex justify-center sm:justify-start">
          <Doorframe ticks={SAMPLE_TICKS} width={280} rowHeight={72} />
        </div>
        <div className="max-w-xl">
          <h1 className="font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
            Two photos. Real measurements. A doorframe that never gets painted over.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-graphite">
            Growth Relay turns the SnapMeasure API into the pencil marks parents used to make
            on a doorframe. A parent takes two quick photos, gets height, chest, waist, inseam,
            and a clothing size back, and watches the ruler fill in as their kid grows.
          </p>
          <p className="mt-4 text-sm text-graphite">
            The ruler on the left is an example. Yours starts empty until the first scan.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/scan"
              className="rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink hover:brightness-95"
            >
              Start a scan
            </Link>
            <Link
              href="/timeline"
              className="rounded-md border border-ink/20 px-5 py-3 font-body text-sm font-semibold text-ink hover:bg-ink/5"
            >
              Look at a timeline
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-20 grid gap-12 sm:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">
            Measuring a growing kid shouldn&apos;t need a tape measure and a guess
          </h2>
          <p className="mt-3 leading-relaxed text-graphite">
            Rulers slip, kids fidget, and most parents end up sizing by whatever fit last season.
            SnapMeasure reads two photos and returns numbers a clothing brand would trust, so the
            size you buy is the size that actually fits.
          </p>
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">
            The ruler predicts the next outgrow, not just the last one
          </h2>
          <p className="mt-3 leading-relaxed text-graphite">
            Once there are two or more scans, Growth Relay reads the growth rate between them and
            marks roughly when the current size will stop fitting. It shows up right on the
            doorframe, next to the marks that came before it.
          </p>
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">
            Outgrown doesn&apos;t have to mean wasted
          </h2>
          <p className="mt-3 leading-relaxed text-graphite">
            When a scan shows a kid has moved past a size, Growth Relay looks for another family
            or donation drive that needs exactly that size right now, and threads the two
            together instead of letting the clothes sit in a bag in the closet.
          </p>
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">
            Every match is textile waste that didn&apos;t happen
          </h2>
          <p className="mt-3 leading-relaxed text-graphite">
            The donation screen keeps a running count of pounds diverted from landfill, so the
            impact of one outgrown pair of pants is visible, not abstract.
          </p>
        </div>
      </section>
    </div>
  );
}
