"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ThreadLine from "@/components/ThreadLine";
import ImpactCounter from "@/components/ImpactCounter";
import { loadScans, loadMatches, saveMatch } from "@/lib/storage";
import { Scan, ClothingSize, DonationMatch } from "@/lib/types";
import { sortScansByDate } from "@/lib/growth";
import { findMatches, LBS_DIVERTED_PER_ITEM, DONATION_REQUESTS } from "@/lib/donations";

type OutgrownItem = {
  size: ClothingSize;
  scanId: string;
  lastWorn: string;
};

function outgrownItemsFrom(scans: Scan[]): OutgrownItem[] {
  const ordered = sortScansByDate(scans);
  if (ordered.length < 2) return [];
  const currentSize = ordered[ordered.length - 1].size;

  const seen = new Map<ClothingSize, OutgrownItem>();
  for (const scan of ordered) {
    if (scan.size === currentSize) continue;
    seen.set(scan.size, { size: scan.size, scanId: scan.id, lastWorn: scan.capturedAt });
  }
  return Array.from(seen.values());
}

export default function DonatePage() {
  const [scans, setScans] = useState<Scan[] | null>(null);
  const [matches, setMatches] = useState<DonationMatch[]>([]);
  const [openSize, setOpenSize] = useState<ClothingSize | null>(null);

  useEffect(() => {
    setScans(loadScans());
    setMatches(loadMatches());
  }, []);

  const outgrownItems = useMemo(() => outgrownItemsFrom(scans ?? []), [scans]);
  const matchedSizes = new Set(matches.map((match) => match.size));
  const unmatchedItems = outgrownItems.filter((item) => !matchedSizes.has(item.size));

  function confirmMatch(item: OutgrownItem, requestId: string) {
    const match = saveMatch({
      requestId,
      scanId: item.scanId,
      size: item.size,
      matchedAt: new Date().toISOString(),
    });
    setMatches(match);
    setOpenSize(null);
  }

  if (scans === null) {
    return null;
  }

  const poundsDiverted = matches.length * LBS_DIVERTED_PER_ITEM;

  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <h1 className="font-display text-3xl font-semibold text-ink">Donate</h1>
      <p className="mt-2 text-graphite">
        Clothes a kid has outgrown, matched to a family or drive that needs that exact size.
      </p>

      <div className="mt-8">
        <ImpactCounter matchCount={matches.length} poundsDiverted={poundsDiverted} />
      </div>

      {outgrownItems.length === 0 && (
        <div className="mt-10 rounded-lg border border-ink/15 bg-white/40 p-6 text-center">
          <p className="text-graphite">
            Nothing outgrown yet. Once a second scan shows a bigger size, whatever they grew out
            of shows up here ready to match.
          </p>
          <Link
            href="/scan"
            className="mt-5 inline-block rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink hover:brightness-95"
          >
            Log a scan
          </Link>
        </div>
      )}

      {unmatchedItems.length > 0 && (
        <div className="mt-10 space-y-6">
          <h2 className="font-display text-lg font-semibold text-ink">Ready to match</h2>
          {unmatchedItems.map((item) => {
            const candidates = findMatches(item.size);
            const isOpen = openSize === item.size;
            return (
              <div key={item.size} className="rounded-lg border border-ink/15 bg-white/40 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm text-graphite">Outgrown</p>
                    <p className="font-mono text-lg font-semibold text-ink">Size {item.size}</p>
                  </div>
                  <button
                    onClick={() => setOpenSize(isOpen ? null : item.size)}
                    className="rounded-md bg-ink px-4 py-2 font-body text-sm font-semibold text-chalk hover:brightness-110"
                  >
                    {isOpen ? "Hide matches" : "Find a match"}
                  </button>
                </div>

                {isOpen && (
                  <div className="mt-5 space-y-4">
                    {candidates.length === 0 && (
                      <p className="text-graphite">
                        Nobody nearby needs a size {item.size} right now. Check back after the
                        next scan cycle, requests refresh often.
                      </p>
                    )}
                    {candidates.map((request) => (
                      <div key={request.id} className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                        <div className="rounded-md border border-ink/15 bg-chalk px-4 py-3 sm:w-56">
                          <p className="font-medium text-ink">Size {item.size}</p>
                          <p className="text-xs text-graphite">Last worn {new Date(item.lastWorn).toLocaleDateString()}</p>
                        </div>
                        <ThreadLine />
                        <div className="flex flex-1 items-center justify-between gap-3 rounded-md border border-ink/15 bg-chalk px-4 py-3">
                          <div>
                            <p className="font-medium text-ink">{request.requester}</p>
                            <p className="text-xs text-graphite">{request.location} · {request.note}</p>
                          </div>
                          <button
                            onClick={() => confirmMatch(item, request.id)}
                            className="whitespace-nowrap rounded-md bg-marigold px-3 py-2 font-body text-xs font-semibold text-ink hover:brightness-95"
                          >
                            Confirm match
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {matches.length > 0 && (
        <div className="mt-12 space-y-4">
          <h2 className="font-display text-lg font-semibold text-ink">Matched</h2>
          {matches.map((match) => {
            const request = DONATION_REQUESTS.find((r) => r.id === match.requestId);
            return (
              <div key={`${match.requestId}-${match.scanId}`} className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                <div className="rounded-md border border-pine/20 bg-pine/5 px-4 py-3 sm:w-56">
                  <p className="font-medium text-ink">Size {match.size}</p>
                  <p className="text-xs text-graphite">Matched {new Date(match.matchedAt).toLocaleDateString()}</p>
                </div>
                <ThreadLine />
                <div className="flex-1 rounded-md border border-pine/20 bg-pine/5 px-4 py-3">
                  <p className="font-medium text-ink">{request?.requester ?? "A matched family"}</p>
                  <p className="text-xs text-graphite">{request?.location}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
