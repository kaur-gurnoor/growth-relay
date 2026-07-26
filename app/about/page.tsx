import type { Metadata } from "next";
import { Ruler, HeartHandshake, ShieldCheck } from "lucide-react";
import Card from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "About",
  description: "Why Growth Relay exists and how it helps families and kids' clothing find its way to the next family.",
};

const PILLARS = [
  {
    icon: Ruler,
    title: "Accurate, not guessed",
    description: "SnapMeasure reads real measurements from two photos, so sizing decisions aren't based on a tape measure a toddler won't hold still for.",
  },
  {
    icon: ShieldCheck,
    title: "Verified, not assumed",
    description: "Every donation request gets its entered size cross-checked against the photo, with a confidence score attached, not blind trust.",
  },
  {
    icon: HeartHandshake,
    title: "Passed on, not thrown out",
    description: "An outgrown size is matched to a specific family or drive that needs it, not dropped into a general donation bin.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">About our mission</h1>
      <p className="mt-4 text-lg leading-relaxed text-graphite">
        Growth Relay started from a simple observation: kids outgrow clothes faster than most
        families can track, and faster than most closets can hold onto what still fits someone
        else.
      </p>
      <p className="mt-4 leading-relaxed text-graphite">
        Self-measurement usually means a squirming kid, a bent tape measure, and a size guess that&apos;s
        wrong half the time. Meanwhile, clothes that no longer fit sit in bags because there&apos;s no
        easy way to know which family nearby needs that exact size right now. Growth Relay was
        built to close that gap using the SnapMeasure API: real measurements from two photos,
        tracked over time on a doorframe-style growth ruler, connected directly to a donation
        matching system so an outgrown size becomes someone else&apos;s exact fit instead of landfill.
      </p>

      <div className="mt-10 grid gap-5 sm:grid-cols-3">
        {PILLARS.map((pillar) => (
          <Card key={pillar.title}>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-pine/10 text-pine">
              <pillar.icon size={18} aria-hidden="true" />
            </div>
            <h2 className="mt-3 font-display text-base font-semibold text-ink">{pillar.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-graphite">{pillar.description}</p>
          </Card>
        ))}
      </div>

      <div className="mt-12 rounded-xl2 border border-ink/10 bg-white/50 p-6">
        <h2 className="font-display text-lg font-semibold text-ink">Built for the Measureme Up hackathon</h2>
        <p className="mt-2 text-sm leading-relaxed text-graphite">
          Growth Relay was built for the Measureme Up hackathon, hosted by snap2measure, and
          integrates the SnapMeasure API from the Snap2Wear developer portal as its core mechanic.
          The project is open source, the code is available on GitHub, and it&apos;s meant to be a real
          working demonstration of what measurement accuracy and donation logistics look like when
          they&apos;re the same product instead of two separate ones.
        </p>
      </div>
    </div>
  );
}
