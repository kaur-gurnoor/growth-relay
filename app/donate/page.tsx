"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, HeartHandshake, ShieldAlert, Trash2, XCircle, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import ThreadLine from "@/components/ThreadLine";
import ImpactCounter from "@/components/ImpactCounter";
import DonationRequestFormModal from "@/components/DonationRequestFormModal";
import { useToast } from "@/components/ToastProvider";
import { deleteDonationRequest, getAllDonationRequests, putDonationRequest } from "@/lib/db";
import { findMatches, LBS_DIVERTED_PER_ITEM } from "@/lib/donations";
import { DonationRequest, DonationRequestStatus } from "@/lib/types";

const STATUS_TONE: Record<DonationRequestStatus, "graphite" | "marigold" | "pine" | "berry"> = {
  pending: "graphite",
  matched: "marigold",
  fulfilled: "pine",
  cancelled: "berry",
};

export default function DonatePage() {
  const { notify } = useToast();
  const [requests, setRequests] = useState<DonationRequest[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [openMatchFor, setOpenMatchFor] = useState<string | null>(null);

  async function refresh() {
    const all = await getAllDonationRequests();
    setRequests(all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  }

  useEffect(() => {
    refresh();
  }, []);

  const fulfilledCount = useMemo(
    () => (requests ?? []).filter((request) => request.status === "fulfilled" || request.status === "matched").length,
    [requests]
  );

  async function updateStatus(request: DonationRequest, status: DonationRequestStatus) {
    await putDonationRequest({ ...request, status, updatedAt: new Date().toISOString() });
    notify("success", status === "fulfilled" ? "Marked as fulfilled." : status === "matched" ? "Matched." : "Request cancelled.");
    setOpenMatchFor(null);
    refresh();
  }

  async function removeRequest(request: DonationRequest) {
    await deleteDonationRequest(request.id);
    notify("success", "Request removed.");
    refresh();
  }

  if (requests === null) {
    return (
      <div className="mx-auto flex max-w-4xl items-center justify-center gap-2 px-5 py-24 text-graphite">
        <Loader2 className="animate-spin" size={18} aria-hidden="true" />
        <span className="font-mono text-sm">Loading requests…</span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Donation requests</h1>
          <p className="mt-2 text-graphite">
            Ask for what a kid needs next, or find out who needs the size they just outgrew.
          </p>
        </div>
        <Button onClick={() => setShowForm(true)}>
          <Plus size={16} aria-hidden="true" />
          New request
        </Button>
      </div>

      <div className="mt-8">
        <ImpactCounter matchCount={fulfilledCount} poundsDiverted={fulfilledCount * LBS_DIVERTED_PER_ITEM} />
      </div>

      {requests.length === 0 && (
        <div className="mt-10 rounded-xl2 border border-dashed border-ink/20 bg-white/40 px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ink/5 text-graphite">
            <HeartHandshake size={22} aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-display text-lg font-semibold text-ink">No requests yet</h3>
          <p className="mx-auto mt-2 max-w-sm text-graphite">
            Submit a request for what a kid needs, with sizes and a photo, and Growth Relay will
            help you find a match nearby.
          </p>
          <Button onClick={() => setShowForm(true)} className="mt-5">
            Submit your first request
          </Button>
        </div>
      )}

      <div className="mt-8 space-y-5">
        {requests.map((request) => {
          const candidates = findMatches(request.clothingSize);
          const isMatchOpen = openMatchFor === request.id;
          return (
            <Card key={request.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {request.photoDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={request.photoDataUrl} alt={`Photo for ${request.childName}'s request`} loading="lazy" className="h-14 w-14 rounded-lg object-cover" />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-ink/5 text-graphite">
                      <HeartHandshake size={20} aria-hidden="true" />
                    </div>
                  )}
                  <div>
                    <p className="font-display text-lg font-semibold text-ink">{request.childName}</p>
                    <p className="text-sm text-graphite">{request.neededItems}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge tone="pine">Clothing {request.clothingSize}</Badge>
                      {request.shoeSize && <Badge tone="graphite">Shoe {request.shoeSize}</Badge>}
                      <Badge tone={STATUS_TONE[request.status]}>{request.status}</Badge>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => removeRequest(request)}
                  aria-label={`Delete request for ${request.childName}`}
                  className="rounded p-1.5 text-graphite hover:bg-berry/10 hover:text-berry"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {request.sizeEstimate?.mismatchWithEntered && (
                <div className="mt-4 flex items-start gap-2.5 rounded-md border border-marigold/40 bg-marigold/10 px-4 py-3 text-sm text-ink">
                  <ShieldAlert size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <p>
                    The uploaded photo suggested size {request.sizeEstimate.estimatedSize} instead of{" "}
                    {request.clothingSize} ({Math.round(request.sizeEstimate.confidence * 100)}% confidence).
                    Worth double-checking before it ships.
                  </p>
                </div>
              )}

              {request.notes && <p className="mt-3 text-sm text-graphite">{request.notes}</p>}

              {request.status === "pending" && (
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button variant="secondary" onClick={() => setOpenMatchFor(isMatchOpen ? null : request.id)}>
                    {isMatchOpen ? "Hide matches" : "Find a match"}
                  </Button>
                  <Button variant="ghost" onClick={() => updateStatus(request, "cancelled")}>
                    <XCircle size={15} aria-hidden="true" />
                    Cancel request
                  </Button>
                </div>
              )}

              {request.status === "matched" && (
                <div className="mt-4">
                  <Button variant="secondary" onClick={() => updateStatus(request, "fulfilled")}>
                    Mark fulfilled
                  </Button>
                </div>
              )}

              {isMatchOpen && (
                <div className="mt-5 space-y-4 border-t border-ink/10 pt-5">
                  {candidates.length === 0 && (
                    <p className="text-graphite">
                      Nobody nearby needs a size {request.clothingSize} right now. Check back after
                      the next donation cycle.
                    </p>
                  )}
                  {candidates.map((candidate) => (
                    <div key={candidate.id} className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                      <div className="rounded-md border border-ink/15 bg-chalk px-4 py-3 sm:w-56">
                        <p className="font-medium text-ink">Size {request.clothingSize}</p>
                        <p className="text-xs text-graphite">{request.childName}</p>
                      </div>
                      <ThreadLine />
                      <div className="flex flex-1 items-center justify-between gap-3 rounded-md border border-ink/15 bg-chalk px-4 py-3">
                        <div>
                          <p className="font-medium text-ink">{candidate.requester}</p>
                          <p className="text-xs text-graphite">
                            {candidate.location} · {candidate.note}
                          </p>
                        </div>
                        <Button className="whitespace-nowrap px-3 py-2 text-xs" onClick={() => updateStatus(request, "matched")}>
                          Confirm match
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {showForm && (
        <DonationRequestFormModal
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            refresh();
          }}
        />
      )}
    </div>
  );
}
