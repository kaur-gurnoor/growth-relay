"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Users, HeartHandshake, PackageCheck, Bell, Plus, ScanLine, Activity, Loader2 } from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import Card from "@/components/ui/Card";
import { getAllChildren, getAllDonationRequests, getAllScans } from "@/lib/db";
import { Child, DonationRequest, Scan } from "@/lib/types";

type ActivityItem = {
  id: string;
  label: string;
  timestamp: string;
};

export default function DashboardPage() {
  const [children, setChildren] = useState<Child[] | null>(null);
  const [requests, setRequests] = useState<DonationRequest[] | null>(null);
  const [scans, setScans] = useState<Scan[]>([]);

  useEffect(() => {
    getAllChildren().then(setChildren);
    getAllDonationRequests().then(setRequests);
    getAllScans().then(setScans);
  }, []);

  const activity = useMemo<ActivityItem[]>(() => {
    const items: ActivityItem[] = [];
    (children ?? []).forEach((child) =>
      items.push({ id: `child-${child.id}`, label: `${child.fullName} was added to child records`, timestamp: child.createdAt })
    );
    (requests ?? []).forEach((request) =>
      items.push({ id: `request-${request.id}`, label: `Donation request submitted for ${request.childName}`, timestamp: request.createdAt })
    );
    scans.forEach((scan) => {
      const childName = (children ?? []).find((child) => child.id === scan.childId)?.fullName ?? "A child";
      items.push({ id: `scan-${scan.id}`, label: `${childName} was scanned at ${scan.heightCm} cm`, timestamp: scan.capturedAt });
    });
    return items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 6);
  }, [children, requests, scans]);

  if (children === null || requests === null) {
    return (
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-5 py-24 text-graphite">
        <Loader2 className="animate-spin" size={18} aria-hidden="true" />
        <span className="font-mono text-sm">Loading your dashboard…</span>
      </div>
    );
  }

  const activeRequests = requests.filter((request) => request.status === "pending" || request.status === "matched").length;
  const completedDonations = requests.filter((request) => request.status === "fulfilled").length;
  const pendingCount = requests.filter((request) => request.status === "pending").length;

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <h1 className="font-display text-3xl font-semibold text-ink">Dashboard</h1>
      <p className="mt-2 text-graphite">Where things stand across every family you&apos;re tracking.</p>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Children registered" value={children.length} icon={Users} />
        <StatCard label="Active donation requests" value={activeRequests} icon={HeartHandshake} />
        <StatCard label="Completed donations" value={completedDonations} icon={PackageCheck} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[2fr,1fr]">
        <Card>
          <h2 className="font-display text-lg font-semibold text-ink">Recent activity</h2>
          {activity.length === 0 ? (
            <p className="mt-3 text-graphite">Nothing logged yet. Add a child or run a scan to get started.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {activity.map((item) => (
                <li key={item.id} className="flex items-start gap-3 border-b border-ink/5 pb-3 last:border-0 last:pb-0">
                  <Activity size={16} className="mt-0.5 flex-shrink-0 text-pine" aria-hidden="true" />
                  <div>
                    <p className="text-sm text-ink">{item.label}</p>
                    <p className="font-mono text-xs text-graphite">{new Date(item.timestamp).toLocaleString()}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="font-display text-lg font-semibold text-ink">Quick actions</h2>
            <div className="mt-4 flex flex-col gap-2.5">
              <Link href="/children" className="flex items-center gap-2 rounded-md border border-ink/15 px-4 py-2.5 text-sm font-medium text-ink hover:bg-ink/5">
                <Plus size={15} aria-hidden="true" />
                Add a child
              </Link>
              <Link href="/donate" className="flex items-center gap-2 rounded-md border border-ink/15 px-4 py-2.5 text-sm font-medium text-ink hover:bg-ink/5">
                <HeartHandshake size={15} aria-hidden="true" />
                New donation request
              </Link>
              <Link href="/scan" className="flex items-center gap-2 rounded-md border border-ink/15 px-4 py-2.5 text-sm font-medium text-ink hover:bg-ink/5">
                <ScanLine size={15} aria-hidden="true" />
                Start a scan
              </Link>
            </div>
          </Card>

          <Card>
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <Bell size={17} aria-hidden="true" />
              Notifications
            </h2>
            {pendingCount === 0 ? (
              <p className="mt-3 text-sm text-graphite">You&apos;re caught up, nothing waiting on you.</p>
            ) : (
              <p className="mt-3 text-sm text-ink">
                {pendingCount} donation request{pendingCount === 1 ? "" : "s"} still waiting for a match.{" "}
                <Link href="/donate" className="font-medium text-pine hover:underline">
                  Review them
                </Link>
                .
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
