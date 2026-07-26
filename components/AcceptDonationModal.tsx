"use client";

import { useEffect, useState } from "react";
import { X, ShieldCheck, Truck, Package, MapPin, CheckCircle2, XCircle, Lock } from "lucide-react";
import Button from "./ui/Button";
import Badge from "./ui/Badge";
import { useToast } from "./ToastProvider";
import { getMatchesForOffer, putDonationMatch, putDonationRequest, putDonorOffer } from "@/lib/db";
import { acceptMatch, completeMatch, declineMatch, statusForOffer, statusForRequest } from "@/lib/matching";
import { DonationMatch, DonationRequest, DonorOffer } from "@/lib/types";
import { CONTACT_METHOD_LABEL, DELIVERY_METHOD_LABEL, MATCH_STATUS_LABEL, MATCH_STATUS_TONE } from "@/lib/statusLabels";

type Step = "review" | "accept-confirm" | "decline-confirm" | "details";

type AcceptDonationModalProps = {
  request: DonationRequest;
  match: DonationMatch;
  offer: DonorOffer;
  allMatchesForRequest: DonationMatch[];
  onClose: () => void;
  onUpdated: () => void;
  initialStep?: Step;
};

export default function AcceptDonationModal({
  request,
  match,
  offer,
  allMatchesForRequest,
  onClose,
  onUpdated,
  initialStep,
}: AcceptDonationModalProps) {
  const { notify } = useToast();
  const [currentMatch, setCurrentMatch] = useState(match);
  const [step, setStep] = useState<Step>(
    initialStep ?? (match.status === "awaiting_approval" ? "review" : "details")
  );
  const [working, setWorking] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function syncOfferStatus() {
    const offerMatches = await getMatchesForOffer(offer.id);
    const nextStatus = statusForOffer(offerMatches.map((entry) => (entry.id === currentMatch.id ? currentMatch : entry)));
    if (nextStatus !== offer.status) {
      await putDonorOffer({ ...offer, status: nextStatus, updatedAt: new Date().toISOString() });
    }
  }

  async function handleAcceptConfirm() {
    if (working) return;
    setWorking(true);
    try {
      const accepted = acceptMatch(currentMatch);
      await putDonationMatch(accepted);

      const siblings = allMatchesForRequest.filter(
        (entry) => entry.id !== currentMatch.id && entry.status === "awaiting_approval"
      );
      await Promise.all(siblings.map((sibling) => putDonationMatch(declineMatch(sibling))));

      const finalMatches = [accepted, ...allMatchesForRequest.filter((entry) => entry.id !== currentMatch.id)];
      const nextRequestStatus = statusForRequest(finalMatches);
      await putDonationRequest({ ...request, status: nextRequestStatus, updatedAt: new Date().toISOString() });

      setCurrentMatch(accepted);
      await syncOfferStatus();

      notify("success", "Donation accepted. Delivery information is now shared.");
      setStep("details");
      onUpdated();
    } catch {
      notify("error", "That didn't go through. Try again.");
    } finally {
      setWorking(false);
    }
  }

  async function handleDeclineConfirm() {
    if (working) return;
    setWorking(true);
    try {
      const declined = declineMatch(currentMatch);
      await putDonationMatch(declined);

      const finalMatches = [declined, ...allMatchesForRequest.filter((entry) => entry.id !== currentMatch.id)];
      const nextRequestStatus = statusForRequest(finalMatches);
      await putDonationRequest({ ...request, status: nextRequestStatus, updatedAt: new Date().toISOString() });

      setCurrentMatch(declined);
      await syncOfferStatus();

      notify("success", "Match declined. The request stays open for other donors.");
      onUpdated();
      onClose();
    } catch {
      notify("error", "That didn't go through. Try again.");
    } finally {
      setWorking(false);
    }
  }

  async function handleConfirmReceipt() {
    if (working) return;
    setWorking(true);
    try {
      const completed = completeMatch(currentMatch);
      await putDonationMatch(completed);

      const finalMatches = [completed, ...allMatchesForRequest.filter((entry) => entry.id !== currentMatch.id)];
      const nextRequestStatus = statusForRequest(finalMatches);
      await putDonationRequest({ ...request, status: nextRequestStatus, updatedAt: new Date().toISOString() });

      setCurrentMatch(completed);
      await syncOfferStatus();

      notify("success", "Marked as received. Thanks for confirming.");
      onUpdated();
    } catch {
      notify("error", "That didn't go through. Try again.");
    } finally {
      setWorking(false);
    }
  }

  const deliveryInfo = request.deliveryInfo;
  const fulfillment = currentMatch.fulfillment;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4 py-8 animate-fade-in"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="accept-donation-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl2 bg-chalk p-6 shadow-card-hover animate-scale-in"
      >
        <div className="flex items-start justify-between">
          <h2 id="accept-donation-title" className="font-display text-xl font-semibold text-ink">
            {step === "review" && "A donation match was found"}
            {step === "accept-confirm" && "Accept this donation?"}
            {step === "decline-confirm" && "Decline this match?"}
            {step === "details" && "Donation details"}
          </h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 text-graphite hover:bg-ink/5">
            <X size={20} />
          </button>
        </div>

        {step === "review" && (
          <div className="mt-4">
            <p className="text-sm text-graphite">
              For <span className="font-medium text-ink">{request.childName}</span>, needing{" "}
              {request.neededItems}.
            </p>

            <div className="mt-4 flex items-start gap-3 rounded-lg border border-ink/10 bg-white/60 p-3">
              {offer.photoDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={offer.photoDataUrl} alt="" className="h-16 w-16 rounded-md object-cover" />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-md bg-ink/5 text-graphite">
                  <Package size={22} aria-hidden="true" />
                </div>
              )}
              <div>
                <p className="font-medium text-ink">{offer.itemDescription}</p>
                <p className="mt-1 text-xs text-graphite">
                  Donor: {offer.donorName}
                  {offer.clothingSize ? ` · Clothing ${offer.clothingSize}` : ""}
                  {offer.shoeSize ? ` · Shoe ${offer.shoeSize}` : ""}
                  {offer.location ? ` · ${offer.location}` : ""}
                </p>
                {offer.notes && <p className="mt-1 text-xs text-graphite">&ldquo;{offer.notes}&rdquo;</p>}
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-md border border-pine/25 bg-pine/5 px-3 py-2 text-xs text-pine">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Match score {currentMatch.matchScore}/100{currentMatch.matchReasons[0] ? `: ${currentMatch.matchReasons[0]}` : ""}</span>
            </div>

            {currentMatch.matchReasons.length > 1 && (
              <ul className="mt-2 list-inside list-disc text-xs text-graphite">
                {currentMatch.matchReasons.slice(1).map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            )}

            <p className="mt-4 text-xs text-graphite">
              Matched {new Date(currentMatch.createdAt).toLocaleDateString()}. Next step: accept to share
              delivery information, or decline to keep looking.
            </p>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <Button variant="ghost" onClick={() => setStep("decline-confirm")}>
                <XCircle size={15} aria-hidden="true" />
                Decline
              </Button>
              <Button onClick={() => setStep("accept-confirm")}>
                <CheckCircle2 size={15} aria-hidden="true" />
                Accept donation
              </Button>
            </div>
          </div>
        )}

        {step === "accept-confirm" && (
          <div className="mt-4">
            <div className="flex items-start gap-2.5 rounded-md border border-pine/25 bg-pine/5 px-4 py-3 text-sm text-ink">
              <Lock size={16} className="mt-0.5 flex-shrink-0 text-pine" aria-hidden="true" />
              <p>
                You have accepted this donation. Delivery information will now be shared with the
                donor so they can send the items to {request.childName}.
              </p>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setStep("review")} disabled={working}>
                Back
              </Button>
              <Button onClick={handleAcceptConfirm} disabled={working}>
                {working ? "Confirming…" : "Confirm acceptance"}
              </Button>
            </div>
          </div>
        )}

        {step === "decline-confirm" && (
          <div className="mt-4">
            <p className="text-sm text-ink">
              Decline this donation match for {request.childName}? The request stays open so other
              donors can still be matched.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setStep("review")} disabled={working}>
                Back
              </Button>
              <Button variant="danger" onClick={handleDeclineConfirm} disabled={working}>
                {working ? "Declining…" : "Decline match"}
              </Button>
            </div>
          </div>
        )}

        {step === "details" && (
          <div className="mt-4">
            <Badge tone={MATCH_STATUS_TONE[currentMatch.status]}>{MATCH_STATUS_LABEL[currentMatch.status]}</Badge>

            <section className="mt-4">
              <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-graphite">
                Donation details
              </h3>
              <dl className="mt-2 space-y-1.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-graphite">Items</dt>
                  <dd className="text-right text-ink">{offer.itemDescription}</dd>
                </div>
                {(offer.clothingSize || offer.shoeSize) && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-graphite">Sizes</dt>
                    <dd className="text-right text-ink">
                      {offer.clothingSize ? `Clothing ${offer.clothingSize}` : ""}
                      {offer.clothingSize && offer.shoeSize ? " · " : ""}
                      {offer.shoeSize ? `Shoe ${offer.shoeSize}` : ""}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="text-graphite">Estimated arrival</dt>
                  <dd className="text-right text-ink">
                    {fulfillment?.estimatedArrivalDate
                      ? new Date(fulfillment.estimatedArrivalDate).toLocaleDateString()
                      : "Not provided yet"}
                  </dd>
                </div>
                {offer.notes && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-graphite">Donor notes</dt>
                    <dd className="text-right text-ink">{offer.notes}</dd>
                  </div>
                )}
              </dl>
            </section>

            <section className="mt-5">
              <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold uppercase tracking-wide text-graphite">
                <Truck size={14} aria-hidden="true" />
                Delivery information
              </h3>

              {deliveryInfo?.deliveryMethod === "shipping" && (
                <dl className="mt-2 space-y-1.5 text-sm">
                  <div>
                    <dt className="text-xs text-graphite">Shipping to</dt>
                    <dd className="text-ink">
                      {deliveryInfo.recipientName}
                      <br />
                      {deliveryInfo.addressLine1}
                      {deliveryInfo.addressLine2 ? <><br />{deliveryInfo.addressLine2}</> : null}
                      <br />
                      {deliveryInfo.city}, {deliveryInfo.provinceState} {deliveryInfo.postalCode}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-graphite">Shipping instructions</dt>
                    <dd className="text-ink">{fulfillment?.shippingInstructions ?? "Waiting on the donor to add instructions."}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-graphite">Tracking</dt>
                    <dd className="text-ink">{fulfillment?.trackingInfo ?? "Not available yet."}</dd>
                  </div>
                </dl>
              )}

              {deliveryInfo?.deliveryMethod === "local_dropoff" && (
                <dl className="mt-2 space-y-1.5 text-sm">
                  <div>
                    <dt className="text-xs text-graphite">Drop-off location</dt>
                    <dd className="text-ink">{fulfillment?.dropoffLocation ?? "Waiting on the donor to share a location."}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-graphite">Available times</dt>
                    <dd className="text-ink">{fulfillment?.dropoffAvailableTimes ?? "Not shared yet."}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-graphite">Contact person</dt>
                    <dd className="text-ink">{fulfillment?.dropoffContactPerson ?? "Not shared yet."}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-graphite">Additional instructions</dt>
                    <dd className="text-ink">{fulfillment?.dropoffInstructions ?? "None yet."}</dd>
                  </div>
                </dl>
              )}

              {deliveryInfo?.deliveryMethod === "pickup" && (
                <dl className="mt-2 space-y-1.5 text-sm">
                  <div>
                    <dt className="text-xs text-graphite">Pickup location</dt>
                    <dd className="text-ink">{fulfillment?.pickupLocation ?? "Waiting on the donor to share a location."}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-graphite">Pickup schedule</dt>
                    <dd className="text-ink">{fulfillment?.pickupSchedule ?? "Not shared yet."}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-graphite">Contact details</dt>
                    <dd className="text-ink">{fulfillment?.pickupContactDetails ?? "Not shared yet."}</dd>
                  </div>
                </dl>
              )}

              {!deliveryInfo && (
                <div className="mt-2 flex items-start gap-2 rounded-md border border-marigold/40 bg-marigold/10 px-3 py-2 text-xs text-ink">
                  <MapPin size={14} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>
                    No delivery information is on file for this request yet. Add it from your requests
                    list so the donor knows where to send items.
                  </span>
                </div>
              )}

              <p className="mt-3 text-xs text-graphite">
                Preferred contact:{" "}
                {deliveryInfo
                  ? `${CONTACT_METHOD_LABEL[deliveryInfo.contactMethod]}${
                      deliveryInfo.contactMethod === "email" && deliveryInfo.contactEmail
                        ? ` (${deliveryInfo.contactEmail})`
                        : deliveryInfo.contactMethod === "phone" && deliveryInfo.contactPhone
                        ? ` (${deliveryInfo.contactPhone})`
                        : ""
                    } · Delivery method: ${DELIVERY_METHOD_LABEL[deliveryInfo.deliveryMethod]}`
                  : "Not set"}
              </p>
            </section>

            {currentMatch.status === "accepted" && (
              <p className="mt-5 rounded-md border border-ink/15 bg-white/60 px-3 py-2.5 text-xs text-graphite">
                Waiting on the donor to arrange shipping, drop-off, or pickup details.
              </p>
            )}

            {currentMatch.status === "in_transit" && (
              <div className="mt-5 flex justify-end">
                <Button onClick={handleConfirmReceipt} disabled={working}>
                  {working ? "Confirming…" : "Confirm receipt"}
                </Button>
              </div>
            )}

            {currentMatch.status === "completed" && (
              <p className="mt-5 flex items-center gap-2 text-sm font-medium text-pine">
                <CheckCircle2 size={16} aria-hidden="true" />
                Donation completed
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
