"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Sparkles, PackageCheck, Truck, CheckCircle2 } from "lucide-react";
import Card from "./ui/Card";
import { getAllDonationMatches, getAllDonationRequests } from "@/lib/db";

const LIFECYCLE_STEPS = [
  {
    icon: FileText,
    title: "Request",
    description: "A family lists what a child needs, with sizes and private delivery details.",
  },
  {
    icon: Sparkles,
    title: "Match",
    description: "The system compares requests against available donor items by size, age, and location.",
  },
  {
    icon: PackageCheck,
    title: "Accept",
    description: "The family reviews the match and accepts it, unlocking delivery information for both sides.",
  },
  {
    icon: Truck,
    title: "Deliver",
    description: "The donor ships, drops off, or arranges pickup using the method the family chose.",
  },
  {
    icon: CheckCircle2,
    title: "Complete",
    description: "The family confirms receipt and the donation closes out in their history.",
  },
];

export default function DonationWorkflowPreview() {
  const [stats, setStats] = useState<{ active: number; pendingMatches: number; completed: number } | null>(null);

  useEffect(() => {
    Promise.all([getAllDonationRequests(), getAllDonationMatches()])
      .then(([requests, matches]) => {
        setStats({
          active: requests.filter((request) => request.status !== "completed" && request.status !== "cancelled").length,
          pendingMatches: matches.filter((match) => match.status === "awaiting_approval").length,
          completed: requests.filter((request) => request.status === "completed").length,
        });
      })
      .catch(() => setStats({ active: 0, pendingMatches: 0, completed: 0 }));
  }, []);

  return (
    <section className="border-y border-ink/10 bg-paper/60">
      <div className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="font-display text-2xl font-semibold text-ink sm:text-3xl">How a donation moves</h2>
        <p className="mt-2 max-w-2xl text-graphite">
          Request, matching, delivery, and confirmation, all tracked in one lifecycle so nobody has
          to guess where a donation stands.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {LIFECYCLE_STEPS.map((step) => (
            <Card key={step.title} interactive>
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-pine/10 text-pine">
                <step.icon size={20} aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-graphite">{step.description}</p>
            </Card>
          ))}
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          <Card className="text-center">
            <p className="font-mono text-3xl font-semibold text-pine">{stats ? stats.active : "—"}</p>
            <p className="mt-1 text-sm text-graphite">active requests in your account</p>
          </Card>
          <Card className="text-center">
            <p className="font-mono text-3xl font-semibold text-marigold">{stats ? stats.pendingMatches : "—"}</p>
            <p className="mt-1 text-sm text-graphite">matches waiting on a decision</p>
          </Card>
          <Card className="text-center">
            <p className="font-mono text-3xl font-semibold text-pine">{stats ? stats.completed : "—"}</p>
            <p className="mt-1 text-sm text-graphite">donations completed</p>
          </Card>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink hover:brightness-95"
          >
            View your dashboard
          </Link>
          <Link
            href="/donate"
            className="rounded-md border border-ink/20 px-5 py-3 font-body text-sm font-semibold text-ink hover:bg-ink/5"
          >
            Manage donations
          </Link>
        </div>
      </div>
    </section>
  );
}
