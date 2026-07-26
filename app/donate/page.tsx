"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  HeartHandshake,
  ShieldAlert,
  Trash2,
  XCircle,
  Loader2,
  MapPin,
  RefreshCw,
  Package,
  Gift,
  Truck,
  Ban,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import ImpactCounter from "@/components/ImpactCounter";
import DonationRequestFormModal from "@/components/DonationRequestFormModal";
import DeliveryInfoFormModal from "@/components/DeliveryInfoFormModal";
import DonorOfferFormModal from "@/components/DonorOfferFormModal";
import AcceptDonationModal from "@/components/AcceptDonationModal";
import FulfillmentFormModal from "@/components/FulfillmentFormModal";
import { useToast } from "@/components/ToastProvider";
import {
  deleteDonationMatch,
  deleteDonationRequest,
  deleteDonorOffer,
  getAllChildren,
  getAllDonationMatches,
  getAllDonationRequests,
  getAllDonorOffers,
  getMatchesForOffer,
  putDonationMatch,
  putDonationRequest,
  putDonorOffer,
} from "@/lib/db";
import {
  AUTO_MATCH_SCORE_THRESHOLD,
  LBS_DIVERTED_PER_ITEM,
  buildMatch,
  findOfferCandidates,
  findRequestCandidates,
  statusForOffer,
} from "@/lib/matching";
import {
  MATCH_STATUS_LABEL,
  MATCH_STATUS_TONE,
  OFFER_STATUS_LABEL,
  OFFER_STATUS_TONE,
  REQUEST_STATUS_LABEL,
  REQUEST_STATUS_TONE,
} from "@/lib/statusLabels";
import { Child, DonationMatch, DonationRequest, DonorOffer } from "@/lib/types";

type Tab = "requests" | "offers";

export default function DonatePage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<Tab>("requests");

  const [requests, setRequests] = useState<DonationRequest[] | null>(null);
  const [offers, setOffers] = useState<DonorOffer[] | null>(null);
  const [matches, setMatches] = useState<DonationMatch[] | null>(null);
  const [children, setChildren] = useState<Child[]>([]);

  const [showRequestForm, setShowRequestForm] = useState(false);
  const [deliveryTarget, setDeliveryTarget] = useState<DonationRequest | null>(null);
  const [offerFormTarget, setOfferFormTarget] = useState<DonorOffer | "new" | null>(null);
  const [acceptModal, setAcceptModal] = useState<{
    request: DonationRequest;
    match: DonationMatch;
    offer: DonorOffer;
    allMatchesForRequest: DonationMatch[];
    initialStep?: "review" | "accept-confirm" | "decline-confirm" | "details";
  } | null>(null);
  const [fulfillmentModal, setFulfillmentModal] = useState<{
    request: DonationRequest;
    match: DonationMatch;
    offer: DonorOffer;
    allMatchesForRequest: DonationMatch[];
  } | null>(null);
  const [pendingDeleteRequest, setPendingDeleteRequest] = useState<DonationRequest | null>(null);
  const [pendingDeleteOffer, setPendingDeleteOffer] = useState<DonorOffer | null>(null);

  async function refresh() {
    const [requestRows, offerRows, matchRows, childRows] = await Promise.all([
      getAllDonationRequests(),
      getAllDonorOffers(),
      getAllDonationMatches(),
      getAllChildren(),
    ]);
    setRequests(requestRows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    setOffers(offerRows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    setMatches(matchRows);
    setChildren(childRows);
  }

  useEffect(() => {
    refresh();
  }, []);

  const completedCount = useMemo(() => (matches ?? []).filter((match) => match.status === "completed").length, [matches]);

  function matchesForRequest(requestId: string): DonationMatch[] {
    return (matches ?? []).filter((match) => match.donationRequestId === requestId);
  }

  function matchesForOffer(offerId: string): DonationMatch[] {
    return (matches ?? []).filter((match) => match.donorOfferId === offerId);
  }

  function offerById(id: string): DonorOffer | undefined {
    return (offers ?? []).find((offer) => offer.id === id);
  }

  function requestById(id: string): DonationRequest | undefined {
    return (requests ?? []).find((request) => request.id === id);
  }

  async function syncOfferReservation(offer: DonorOffer) {
    const now = new Date().toISOString();
    await putDonorOffer({ ...offer, status: "reserved", updatedAt: now });
  }

  async function tryAutoMatchRequest(request: DonationRequest, silent = false) {
    const candidates = findOfferCandidates(request, offers ?? [], children);
    const top = candidates[0];
    if (!top || top.score < AUTO_MATCH_SCORE_THRESHOLD) {
      if (!silent) notify("success", "No matching donor items yet. Growth Relay will keep checking.");
      return;
    }
    const match = buildMatch(request, top.offer, top.score, top.reasons);
    await putDonationMatch(match);
    await putDonationRequest({ ...request, status: "awaiting_approval", updatedAt: new Date().toISOString() });
    await syncOfferReservation(top.offer);
    notify("success", `Found a potential donor for ${request.childName}.`);
    refresh();
  }

  async function tryAutoMatchOffer(offer: DonorOffer) {
    const candidates = findRequestCandidates(offer, requests ?? [], children);
    const top = candidates[0];
    if (!top || top.score < AUTO_MATCH_SCORE_THRESHOLD) return;
    const match = buildMatch(top.request, offer, top.score, top.reasons);
    await putDonationMatch(match);
    await putDonationRequest({ ...top.request, status: "awaiting_approval", updatedAt: new Date().toISOString() });
    await syncOfferReservation(offer);
    notify("success", `Found a matching request for your ${offer.itemDescription}.`);
    refresh();
  }

  async function offerToRequest(offer: DonorOffer, candidateRequest: DonationRequest, score: number, reasons: string[]) {
    const match = buildMatch(candidateRequest, offer, score, reasons);
    await putDonationMatch(match);
    await putDonationRequest({ ...candidateRequest, status: "awaiting_approval", updatedAt: new Date().toISOString() });
    await syncOfferReservation(offer);
    notify("success", `Offer sent for ${candidateRequest.childName}. The family will see it on their dashboard.`);
    refresh();
  }

  async function cancelRequest(request: DonationRequest) {
    await putDonationRequest({ ...request, status: "cancelled", updatedAt: new Date().toISOString() });
    notify("success", "Request cancelled.");
    refresh();
  }

  async function removeRequest(request: DonationRequest) {
    const related = matchesForRequest(request.id);
    await Promise.all(related.map((match) => deleteDonationMatch(match.id)));
    await deleteDonationRequest(request.id);
    for (const match of related) {
      const offer = offerById(match.donorOfferId);
      if (!offer) continue;
      const remaining = (await getMatchesForOffer(offer.id)).filter((entry) => entry.id !== match.id);
      const nextStatus = statusForOffer(remaining);
      if (nextStatus !== offer.status) {
        await putDonorOffer({ ...offer, status: nextStatus, updatedAt: new Date().toISOString() });
      }
    }
    notify("success", "Request removed.");
    setPendingDeleteRequest(null);
    refresh();
  }

  async function withdrawOffer(offer: DonorOffer) {
    await putDonorOffer({ ...offer, status: "withdrawn", updatedAt: new Date().toISOString() });
    notify("success", "Offer withdrawn.");
    refresh();
  }

  async function removeOffer(offer: DonorOffer) {
    const related = matchesForOffer(offer.id);
    await Promise.all(related.map((match) => deleteDonationMatch(match.id)));
    await deleteDonorOffer(offer.id);
    notify("success", "Offer removed.");
    setPendingDeleteOffer(null);
    refresh();
  }

  if (requests === null || offers === null || matches === null) {
    return (
      <div className="mx-auto flex max-w-4xl items-center justify-center gap-2 px-5 py-24 text-graphite">
        <Loader2 className="animate-spin" size={18} aria-hidden="true" />
        <span className="font-mono text-sm">Loading donations…</span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Donations</h1>
          <p className="mt-2 text-graphite">
            Ask for what a kid needs, offer what you can give, and track every donation from match
            to delivery.
          </p>
        </div>
        {tab === "requests" ? (
          <Button onClick={() => setShowRequestForm(true)}>
            <Plus size={16} aria-hidden="true" />
            New request
          </Button>
        ) : (
          <Button onClick={() => setOfferFormTarget("new")}>
            <Plus size={16} aria-hidden="true" />
            Offer an item
          </Button>
        )}
      </div>

      <div className="mt-8">
        <ImpactCounter matchCount={completedCount} poundsDiverted={completedCount * LBS_DIVERTED_PER_ITEM} />
      </div>

      <div role="tablist" aria-label="Donation view" className="mt-8 inline-flex rounded-lg border border-ink/15 bg-white/60 p-1">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "requests"}
          onClick={() => setTab("requests")}
          className={`flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition-colors duration-200 ${
            tab === "requests" ? "bg-ink text-chalk" : "text-graphite hover:text-ink"
          }`}
        >
          <HeartHandshake size={15} aria-hidden="true" />
          My requests
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "offers"}
          onClick={() => setTab("offers")}
          className={`flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition-colors duration-200 ${
            tab === "offers" ? "bg-ink text-chalk" : "text-graphite hover:text-ink"
          }`}
        >
          <Gift size={15} aria-hidden="true" />
          Donor offers
        </button>
      </div>

      {tab === "requests" && (
        <div className="mt-6">
          {requests.length === 0 && (
            <div className="rounded-xl2 border border-dashed border-ink/20 bg-white/40 px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ink/5 text-graphite">
                <HeartHandshake size={22} aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-ink">No requests yet</h3>
              <p className="mx-auto mt-2 max-w-sm text-graphite">
                Submit a request for what a kid needs, with sizes, delivery information, and a
                photo, and Growth Relay will help you find a match.
              </p>
              <Button onClick={() => setShowRequestForm(true)} className="mt-5">
                Submit your first request
              </Button>
            </div>
          )}

          <div className="space-y-5">
            {requests.map((request) => {
              const requestMatches = matchesForRequest(request.id);
              const pendingMatches = requestMatches.filter((match) => match.status === "awaiting_approval");
              const activeMatch = requestMatches.find(
                (match) => match.status === "accepted" || match.status === "in_transit" || match.status === "completed"
              );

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
                          <Badge tone={REQUEST_STATUS_TONE[request.status]}>{REQUEST_STATUS_LABEL[request.status]}</Badge>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => setPendingDeleteRequest(request)}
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

                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-graphite">
                    <MapPin size={13} aria-hidden="true" />
                    <span>{request.deliveryInfo ? "Delivery information on file" : "No delivery information yet"}</span>
                    <button
                      onClick={() => setDeliveryTarget(request)}
                      className="font-medium text-pine underline-offset-2 hover:underline"
                    >
                      {request.deliveryInfo ? "Edit" : "Add it"}
                    </button>
                  </div>

                  {request.status === "pending" && (
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Button variant="secondary" onClick={() => tryAutoMatchRequest(request)}>
                        <RefreshCw size={14} aria-hidden="true" />
                        Check for matches
                      </Button>
                      <Button variant="ghost" onClick={() => cancelRequest(request)}>
                        <XCircle size={15} aria-hidden="true" />
                        Cancel request
                      </Button>
                    </div>
                  )}

                  {pendingMatches.length > 0 && (
                    <div className="mt-5 space-y-3 border-t border-ink/10 pt-5">
                      <p className="text-sm font-medium text-ink">
                        {pendingMatches.length} donor{pendingMatches.length === 1 ? "" : "s"} waiting on your decision
                      </p>
                      {pendingMatches.map((match) => {
                        const offer = offerById(match.donorOfferId);
                        if (!offer) return null;
                        return (
                          <div key={match.id} className="flex items-center justify-between gap-3 rounded-md border border-marigold/30 bg-marigold/5 px-4 py-3">
                            <div>
                              <p className="font-medium text-ink">{offer.itemDescription}</p>
                              <p className="text-xs text-graphite">
                                From {offer.donorName} · Match score {match.matchScore}/100
                              </p>
                            </div>
                            <Button
                              className="whitespace-nowrap px-3 py-2 text-xs"
                              onClick={() =>
                                setAcceptModal({ request, match, offer, allMatchesForRequest: requestMatches, initialStep: "review" })
                              }
                            >
                              Review match
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeMatch && (() => {
                    const offer = offerById(activeMatch.donorOfferId);
                    if (!offer) return null;
                    return (
                      <div className="mt-5 flex items-center justify-between gap-3 rounded-md border border-ink/15 bg-white/60 px-4 py-3">
                        <div>
                          <p className="font-medium text-ink">{offer.itemDescription}</p>
                          <p className="text-xs text-graphite">
                            From {offer.donorName} ·{" "}
                            <Badge tone={MATCH_STATUS_TONE[activeMatch.status]}>{MATCH_STATUS_LABEL[activeMatch.status]}</Badge>
                          </p>
                        </div>
                        <Button
                          variant="secondary"
                          className="whitespace-nowrap px-3 py-2 text-xs"
                          onClick={() =>
                            setAcceptModal({ request, match: activeMatch, offer, allMatchesForRequest: requestMatches, initialStep: "details" })
                          }
                        >
                          View details
                        </Button>
                      </div>
                    );
                  })()}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {tab === "offers" && (
        <div className="mt-6">
          {offers.length === 0 && (
            <div className="rounded-xl2 border border-dashed border-ink/20 bg-white/40 px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ink/5 text-graphite">
                <Gift size={22} aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-ink">No offers listed yet</h3>
              <p className="mx-auto mt-2 max-w-sm text-graphite">
                List an outgrown item and Growth Relay will surface requests from families who need
                that exact size.
              </p>
              <Button onClick={() => setOfferFormTarget("new")} className="mt-5">
                Offer your first item
              </Button>
            </div>
          )}

          <div className="space-y-5">
            {offers.map((offer) => {
              const offerMatches = matchesForOffer(offer.id);
              const candidates = offer.status === "available" ? findRequestCandidates(offer, requests, children) : [];

              return (
                <Card key={offer.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {offer.photoDataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={offer.photoDataUrl} alt={`Photo of ${offer.itemDescription}`} loading="lazy" className="h-14 w-14 rounded-lg object-cover" />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-ink/5 text-graphite">
                          <Package size={20} aria-hidden="true" />
                        </div>
                      )}
                      <div>
                        <p className="font-display text-lg font-semibold text-ink">{offer.itemDescription}</p>
                        <p className="text-sm text-graphite">
                          From {offer.donorName}
                          {offer.location ? ` · ${offer.location}` : ""}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {offer.clothingSize && <Badge tone="pine">Clothing {offer.clothingSize}</Badge>}
                          {offer.shoeSize && <Badge tone="graphite">Shoe {offer.shoeSize}</Badge>}
                          <Badge tone={OFFER_STATUS_TONE[offer.status]}>{OFFER_STATUS_LABEL[offer.status]}</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      {offer.status === "available" && (
                        <button
                          onClick={() => withdrawOffer(offer)}
                          aria-label={`Withdraw offer for ${offer.itemDescription}`}
                          className="rounded p-1.5 text-graphite hover:bg-ink/5"
                          title="Withdraw offer"
                        >
                          <Ban size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => setPendingDeleteOffer(offer)}
                        aria-label={`Delete offer for ${offer.itemDescription}`}
                        className="rounded p-1.5 text-graphite hover:bg-berry/10 hover:text-berry"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {offer.notes && <p className="mt-3 text-sm text-graphite">{offer.notes}</p>}

                  {offerMatches.length > 0 && (
                    <div className="mt-5 space-y-3 border-t border-ink/10 pt-5">
                      {offerMatches.map((match) => {
                        const request = requestById(match.donationRequestId);
                        if (!request) return null;
                        return (
                          <div key={match.id} className="flex items-center justify-between gap-3 rounded-md border border-ink/15 bg-white/60 px-4 py-3">
                            <div>
                              <p className="font-medium text-ink">For {request.childName}</p>
                              <p className="text-xs text-graphite">
                                <Badge tone={MATCH_STATUS_TONE[match.status]}>{MATCH_STATUS_LABEL[match.status]}</Badge>
                              </p>
                            </div>
                            {(match.status === "accepted" || match.status === "in_transit") && (
                              <Button
                                className="whitespace-nowrap px-3 py-2 text-xs"
                                onClick={() =>
                                  setFulfillmentModal({ request, match, offer, allMatchesForRequest: matchesForRequest(request.id) })
                                }
                              >
                                <Truck size={13} aria-hidden="true" />
                                {match.status === "in_transit" ? "Update delivery" : "Confirm delivery"}
                              </Button>
                            )}
                            {match.status === "awaiting_approval" && (
                              <span className="text-xs text-graphite">Waiting on the family</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {offer.status === "available" && candidates.length > 0 && (
                    <div className="mt-5 space-y-3 border-t border-ink/10 pt-5">
                      <p className="text-sm font-medium text-ink">Requests that match this item</p>
                      {candidates.slice(0, 5).map((candidate) => (
                        <div key={candidate.request.id} className="flex items-center justify-between gap-3 rounded-md border border-pine/20 bg-pine/5 px-4 py-3">
                          <div>
                            <p className="font-medium text-ink">{candidate.request.childName}</p>
                            <p className="text-xs text-graphite">
                              {candidate.request.neededItems} · Match score {candidate.score}/100
                            </p>
                          </div>
                          <Button
                            className="whitespace-nowrap px-3 py-2 text-xs"
                            onClick={() => offerToRequest(offer, candidate.request, candidate.score, candidate.reasons)}
                          >
                            Offer this item
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {showRequestForm && (
        <DonationRequestFormModal
          onClose={() => setShowRequestForm(false)}
          onSaved={(request) => {
            setShowRequestForm(false);
            tryAutoMatchRequest(request, true).then(refresh);
          }}
        />
      )}

      {deliveryTarget && (
        <DeliveryInfoFormModal
          request={deliveryTarget}
          onClose={() => setDeliveryTarget(null)}
          onSaved={() => {
            setDeliveryTarget(null);
            refresh();
          }}
        />
      )}

      {offerFormTarget && (
        <DonorOfferFormModal
          offer={offerFormTarget === "new" ? undefined : offerFormTarget}
          onClose={() => setOfferFormTarget(null)}
          onSaved={(offer) => {
            setOfferFormTarget(null);
            tryAutoMatchOffer(offer).then(refresh);
          }}
        />
      )}

      {acceptModal && (
        <AcceptDonationModal
          request={acceptModal.request}
          match={acceptModal.match}
          offer={acceptModal.offer}
          allMatchesForRequest={acceptModal.allMatchesForRequest}
          initialStep={acceptModal.initialStep}
          onClose={() => setAcceptModal(null)}
          onUpdated={refresh}
        />
      )}

      {fulfillmentModal && (
        <FulfillmentFormModal
          request={fulfillmentModal.request}
          match={fulfillmentModal.match}
          offer={fulfillmentModal.offer}
          allMatchesForRequest={fulfillmentModal.allMatchesForRequest}
          onClose={() => setFulfillmentModal(null)}
          onSaved={() => {
            setFulfillmentModal(null);
            refresh();
          }}
        />
      )}

      {pendingDeleteRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4 animate-fade-in">
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-request-title" className="w-full max-w-sm rounded-xl2 bg-chalk p-6 shadow-card-hover animate-scale-in">
            <h2 id="delete-request-title" className="font-display text-lg font-semibold text-ink">
              Remove this request?
            </h2>
            <p className="mt-2 text-sm text-graphite">
              This deletes the request for {pendingDeleteRequest.childName} and any matches tied to
              it. It can&apos;t be undone.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setPendingDeleteRequest(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={() => removeRequest(pendingDeleteRequest)}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {pendingDeleteOffer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4 animate-fade-in">
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-offer-title" className="w-full max-w-sm rounded-xl2 bg-chalk p-6 shadow-card-hover animate-scale-in">
            <h2 id="delete-offer-title" className="font-display text-lg font-semibold text-ink">
              Remove this offer?
            </h2>
            <p className="mt-2 text-sm text-graphite">
              This deletes the offer and any matches tied to it. It can&apos;t be undone.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setPendingDeleteOffer(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={() => removeOffer(pendingDeleteOffer)}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
