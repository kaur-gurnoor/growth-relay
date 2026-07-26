"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import Doorframe, { DoorframeTick } from "@/components/Doorframe";
import { getAllChildren, getScansForChild } from "@/lib/db";
import { Child, Scan } from "@/lib/types";
import { predictOutgrow, sortScansByDate, growthRateCmPerMonth } from "@/lib/growth";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });

function ratePerInterval(scans: Scan[]) {
  const ordered = sortScansByDate(scans);
  const rows: { label: string; rate: number }[] = [];
  for (let i = 1; i < ordered.length; i++) {
    const prev = ordered[i - 1];
    const curr = ordered[i];
    const days =
      (new Date(curr.capturedAt).getTime() - new Date(prev.capturedAt).getTime()) /
      (1000 * 60 * 60 * 24);
    const months = days / 30.437;
    const rate = months > 0 ? (curr.heightCm - prev.heightCm) / months : 0;
    rows.push({ label: DATE_FORMAT.format(new Date(curr.capturedAt)), rate: Math.round(rate * 100) / 100 });
  }
  return rows;
}

export default function TimelinePage() {
  const [children, setChildren] = useState<Child[] | null>(null);
  const [activeChildId, setActiveChildId] = useState<string | null>(null);
  const [scans, setScans] = useState<Scan[]>([]);

  useEffect(() => {
    getAllChildren().then((all) => {
      const sorted = all.sort((a, b) => a.fullName.localeCompare(b.fullName));
      setChildren(sorted);
      if (sorted.length > 0) setActiveChildId(sorted[0].id);
    });
  }, []);

  useEffect(() => {
    if (activeChildId) {
      getScansForChild(activeChildId).then(setScans);
    } else {
      setScans([]);
    }
  }, [activeChildId]);

  const activeChild = useMemo(() => children?.find((child) => child.id === activeChildId) ?? null, [children, activeChildId]);

  if (children === null) {
    return <p className="mx-auto max-w-5xl px-5 py-16 text-graphite">Loading…</p>;
  }

  if (children.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-ink">Nothing on the doorframe yet</h1>
        <p className="mt-4 text-graphite">
          Add a child and run a scan, and this page turns into a real growth record.
        </p>
        <Link
          href="/scan"
          className="mt-6 inline-block rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink hover:brightness-95"
        >
          Go to Scan &amp; Verify
        </Link>
      </div>
    );
  }

  const ordered = sortScansByDate(scans);
  const prediction = predictOutgrow(scans);
  const rate = growthRateCmPerMonth(scans);

  const ticks: DoorframeTick[] = ordered.map((scan, index) => ({
    id: scan.id,
    label: DATE_FORMAT.format(new Date(scan.capturedAt)),
    heightCm: scan.heightCm,
    detail: scan.size,
    emphasis: index === ordered.length - 1 ? "milestone" : undefined,
  }));

  if (prediction && prediction.predictedDate) {
    ticks.push({
      id: "prediction",
      label: DATE_FORMAT.format(new Date(prediction.predictedDate)),
      heightCm: prediction.ceilingHeightCm,
      detail: `outgrows ${prediction.size}`,
      emphasis: "prediction",
    });
  }

  const rateRows = ratePerInterval(scans);

  return (
    <div className="mx-auto max-w-5xl px-5 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Timeline</h1>
          <p className="mt-2 text-graphite">
            {ordered.length} scan{ordered.length === 1 ? "" : "s"} logged for {activeChild?.fullName}
            {rate !== null ? `, growing at about ${rate.toFixed(1)} cm a month` : ""}.
          </p>
        </div>
        {children.length > 1 && (
          <select
            value={activeChildId ?? ""}
            onChange={(event) => setActiveChildId(event.target.value)}
            aria-label="Choose a child"
            className="rounded-md border border-ink/20 bg-white px-3 py-2.5 text-sm text-ink focus-visible:border-pine"
          >
            {children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.fullName}
              </option>
            ))}
          </select>
        )}
      </div>

      {ordered.length === 0 ? (
        <div className="mt-10 rounded-xl2 border border-dashed border-ink/20 bg-white/40 px-6 py-14 text-center">
          <p className="text-graphite">No scans yet for {activeChild?.fullName}.</p>
          <Link
            href="/scan"
            className="mt-5 inline-block rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink hover:brightness-95"
          >
            Scan {activeChild?.fullName}
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 sm:grid-cols-[auto,1fr]">
          <Doorframe ticks={ticks} width={320} rowHeight={78} />

          <div>
            {prediction?.predictedDate ? (
              <div className="rounded-lg border border-marigold/30 bg-marigold/10 p-5">
                <p className="font-mono text-sm text-graphite">Outgrow estimate</p>
                <p className="mt-1 text-ink">
                  Size <span className="font-mono font-semibold">{prediction.size}</span> likely
                  stops fitting around{" "}
                  <span className="font-mono font-semibold">
                    {DATE_FORMAT.format(new Date(prediction.predictedDate))}
                  </span>
                  .
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-ink/15 bg-white/40 p-5">
                <p className="text-graphite">
                  One more scan gives Growth Relay enough of a growth rate to predict when the
                  current size runs out.
                </p>
              </div>
            )}

            {rateRows.length > 0 && (
              <div className="mt-8">
                <h2 className="font-display text-lg font-semibold text-ink">Growth rate between scans</h2>
                <div className="mt-3 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={rateRows}>
                      <CartesianGrid stroke="#2B2E3A" strokeOpacity={0.08} vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: "#6B6F76" }}
                        axisLine={{ stroke: "#2B2E3A", strokeOpacity: 0.2 }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fontFamily: "var(--font-mono)", fill: "#6B6F76" }}
                        axisLine={false}
                        tickLine={false}
                        width={40}
                        label={{ value: "cm / mo", angle: -90, position: "insideLeft", fontSize: 11, fill: "#6B6F76" }}
                      />
                      <Tooltip
                        contentStyle={{ fontFamily: "var(--font-mono)", fontSize: 12, borderRadius: 8 }}
                        formatter={(value: number) => [`${value} cm/mo`, "Growth rate"]}
                      />
                      <Bar dataKey="rate" fill="#2F5233" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
