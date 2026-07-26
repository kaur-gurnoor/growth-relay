"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import Doorframe, { DoorframeTick } from "@/components/Doorframe";
import { loadScans } from "@/lib/storage";
import { Scan } from "@/lib/types";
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
  const [scans, setScans] = useState<Scan[] | null>(null);

  useEffect(() => {
    setScans(loadScans());
  }, []);

  if (scans === null) {
    return null;
  }

  if (scans.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-ink">Nothing on the doorframe yet</h1>
        <p className="mt-4 text-graphite">
          The ruler fills in as scans come in. Run the first one and this page turns into a real
          growth record.
        </p>
        <Link
          href="/scan"
          className="mt-6 inline-block rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink hover:brightness-95"
        >
          Take the first scan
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
      <h1 className="font-display text-3xl font-semibold text-ink">Timeline</h1>
      <p className="mt-2 text-graphite">
        {ordered.length} scan{ordered.length === 1 ? "" : "s"} logged
        {rate !== null ? `, growing at about ${rate.toFixed(1)} cm a month` : ""}.
      </p>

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
    </div>
  );
}
