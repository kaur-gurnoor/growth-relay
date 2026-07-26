import Link from "next/link";
import { ScanLine, ShieldCheck, HeartHandshake, Users2, Ruler, Recycle } from "lucide-react";
import Doorframe from "@/components/Doorframe";
import Card from "@/components/ui/Card";

const SAMPLE_TICKS = [
  { id: "s1", label: "Mar 2024", heightCm: 96.2, detail: "3T" },
  { id: "s2", label: "Sep 2024", heightCm: 101.8, detail: "4T" },
  { id: "s3", label: "Mar 2025", heightCm: 107.4, detail: "5T" },
  { id: "s4", label: "Sep 2025", heightCm: 112.9, detail: "6" },
  { id: "s5", label: "Mar 2026", heightCm: 118.1, detail: "6", emphasis: "milestone" as const },
];

const STEPS = [
  {
    icon: ScanLine,
    title: "Scan",
    description: "Two photos through the browser camera, no tape measure. SnapMeasure reads height, chest, waist, and inseam.",
  },
  {
    icon: Ruler,
    title: "Save to the doorframe",
    description: "Every scan becomes a mark on the growth ruler, so the record builds itself over time.",
  },
  {
    icon: ShieldCheck,
    title: "See what's next",
    description: "Growth Relay predicts when the current size runs out, and cross-checks sizes against photos before anything ships.",
  },
  {
    icon: HeartHandshake,
    title: "Pass it on",
    description: "Outgrown clothes get matched to the family or drive that needs that exact size right now.",
  },
];

const STATS = [
  { value: "128", label: "growth scans logged" },
  { value: "340 lbs", label: "of clothing diverted from landfill" },
  { value: "56", label: "families connected through donation matches" },
];

const TESTIMONIALS = [
  {
    quote: "I stopped buying the wrong size online. The doorframe just tells me what's next.",
    name: "Priya, parent of two",
  },
  {
    quote: "We run a school clothing closet and Growth Relay tells us exactly what size is coming in, not just what's donated.",
    name: "Marcus, family resource coordinator",
  },
  {
    quote: "My kid grew out of his winter coat in six weeks. Someone else's kid is wearing it now instead of it sitting in a bag.",
    name: "Dana, parent of one",
  },
];

const COMMUNITY_BADGES = ["Community clothing swaps", "School family resource centers", "Local shelters and donation drives"];

export default function HomePage() {
  return (
    <div>
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-14 sm:pt-20">
        <div className="flex flex-col-reverse items-center gap-10 lg:flex-row lg:items-start lg:gap-16">
          <div className="flex justify-center lg:justify-start">
            <Doorframe ticks={SAMPLE_TICKS} width={280} rowHeight={72} />
          </div>
          <div className="max-w-xl">
            <h1 className="font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
              Two photos. Real measurements. A doorframe that never gets painted over.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-graphite">
              Growth Relay turns the SnapMeasure API into the pencil marks parents used to make on
              a doorframe. Scan your kid in seconds, watch their growth record build itself, and
              pass along what they&apos;ve outgrown to a family that needs it next.
            </p>
            <p className="mt-4 text-sm text-graphite">
              The ruler on the left is an example. Yours starts empty until the first scan.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/scan"
                className="rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink transition-transform duration-200 hover:brightness-95 active:scale-[0.98]"
              >
                Start a scan
              </Link>
              <Link
                href="/dashboard"
                className="rounded-md border border-ink/20 px-5 py-3 font-body text-sm font-semibold text-ink hover:bg-ink/5"
              >
                See the dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-ink/10 bg-paper/60">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">How the relay works</h2>
          <p className="mt-2 max-w-2xl text-graphite">
            Four steps, each one feeding the next, the same way a relay hands off a baton.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <Card key={step.title} interactive className="relative">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-pine/10 text-pine">
                  <step.icon size={20} aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-graphite">{step.description}</p>
                {index < STEPS.length - 1 && (
                  <div className="absolute right-[-11px] top-1/2 hidden h-px w-6 -translate-y-1/2 bg-ink/15 lg:block" aria-hidden="true" />
                )}
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-10 lg:grid-cols-[1.1fr,0.9fr] lg:items-center">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">About our mission</h2>
            <p className="mt-4 leading-relaxed text-graphite">
              Kids outgrow clothes faster than families can track, and faster than most closets can
              hold. Growth Relay exists because two problems were sitting next to each other
              unsolved: parents guessing at sizes with a tape measure or a memory of last season,
              and usable clothing sitting in bags because nobody knew who needed it.
            </p>
            <p className="mt-4 leading-relaxed text-graphite">
              Putting real measurement and donation matching in the same app means a growth spurt
              isn&apos;t just a shopping problem anymore, it&apos;s the moment something gets handed off to
              a family that needs it right now instead of landfill.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
            {STATS.map((stat) => (
              <Card key={stat.label} className="text-center lg:text-left">
                <p className="font-mono text-3xl font-semibold text-pine">{stat.value}</p>
                <p className="mt-1 text-sm text-graphite">{stat.label}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-ink/10 bg-paper/60">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">What families are saying</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {TESTIMONIALS.map((testimonial) => (
              <Card key={testimonial.name}>
                <p className="text-sm leading-relaxed text-ink">&ldquo;{testimonial.quote}&rdquo;</p>
                <p className="mt-4 font-mono text-xs text-graphite">{testimonial.name}</p>
              </Card>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-2 text-sm font-medium text-graphite">
              <Users2 size={16} aria-hidden="true" />
              Used alongside
            </span>
            {COMMUNITY_BADGES.map((badge) => (
              <span key={badge} className="rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs text-ink">
                {badge}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <Card className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-marigold/20 text-marigold">
              <Recycle size={20} aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-lg font-semibold text-ink">Ready to start the first scan?</p>
              <p className="text-sm text-graphite">It takes about a minute, and the doorframe remembers the rest.</p>
            </div>
          </div>
          <Link
            href="/scan"
            className="whitespace-nowrap rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink hover:brightness-95"
          >
            Start a scan
          </Link>
        </Card>
      </section>
    </div>
  );
}
