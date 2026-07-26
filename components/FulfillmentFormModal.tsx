"use client";

import { useRef, useState } from "react";
import { X, MapPin } from "lucide-react";
import Button from "./ui/Button";
import FormField from "./ui/FormField";
import { inputClass } from "./ui/inputStyles";
import { useToast } from "./ToastProvider";
import { getMatchesForOffer, putDonationMatch, putDonationRequest, putDonorOffer } from "@/lib/db";
import { markMatchInTransit, statusForOffer, statusForRequest } from "@/lib/matching";
import { sanitizeText } from "@/lib/validation";
import { DonationMatch, DonationRequest, DonorOffer, FulfillmentDetails } from "@/lib/types";
import { DELIVERY_METHOD_LABEL } from "@/lib/statusLabels";

type FulfillmentFormModalProps = {
  request: DonationRequest;
  match: DonationMatch;
  offer: DonorOffer;
  allMatchesForRequest: DonationMatch[];
  onClose: () => void;
  onSaved: () => void;
};

export default function FulfillmentFormModal({
  request,
  match,
  offer,
  allMatchesForRequest,
  onClose,
  onSaved,
}: FulfillmentFormModalProps) {
  const { notify } = useToast();
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const submitLock = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  const method = request.deliveryInfo?.deliveryMethod;
  const existing = match.fulfillment;

  const [shippingInstructions, setShippingInstructions] = useState(existing?.shippingInstructions ?? "");
  const [trackingInfo, setTrackingInfo] = useState(existing?.trackingInfo ?? "");
  const [dropoffLocation, setDropoffLocation] = useState(existing?.dropoffLocation ?? "");
  const [dropoffAvailableTimes, setDropoffAvailableTimes] = useState(existing?.dropoffAvailableTimes ?? "");
  const [dropoffContactPerson, setDropoffContactPerson] = useState(existing?.dropoffContactPerson ?? "");
  const [dropoffInstructions, setDropoffInstructions] = useState(existing?.dropoffInstructions ?? "");
  const [pickupLocation, setPickupLocation] = useState(existing?.pickupLocation ?? "");
  const [pickupSchedule, setPickupSchedule] = useState(existing?.pickupSchedule ?? "");
  const [pickupContactDetails, setPickupContactDetails] = useState(existing?.pickupContactDetails ?? "");
  const [estimatedArrivalDate, setEstimatedArrivalDate] = useState(existing?.estimatedArrivalDate ?? "");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting || submitLock.current) return;
    setSubmitting(true);
    submitLock.current = true;

    try {
      const fulfillment: FulfillmentDetails = {
        shippingInstructions: shippingInstructions ? sanitizeText(shippingInstructions) : undefined,
        trackingInfo: trackingInfo ? sanitizeText(trackingInfo) : undefined,
        dropoffLocation: dropoffLocation ? sanitizeText(dropoffLocation) : undefined,
        dropoffAvailableTimes: dropoffAvailableTimes ? sanitizeText(dropoffAvailableTimes) : undefined,
        dropoffContactPerson: dropoffContactPerson ? sanitizeText(dropoffContactPerson) : undefined,
        dropoffInstructions: dropoffInstructions ? sanitizeText(dropoffInstructions) : undefined,
        pickupLocation: pickupLocation ? sanitizeText(pickupLocation) : undefined,
        pickupSchedule: pickupSchedule ? sanitizeText(pickupSchedule) : undefined,
        pickupContactDetails: pickupContactDetails ? sanitizeText(pickupContactDetails) : undefined,
        estimatedArrivalDate: estimatedArrivalDate || undefined,
        updatedAt: new Date().toISOString(),
      };

      const updatedMatch = markMatchInTransit(match, fulfillment);
      await putDonationMatch(updatedMatch);

      if (match.status !== "in_transit") {
        const finalMatches = [updatedMatch, ...allMatchesForRequest.filter((entry) => entry.id !== match.id)];
        await putDonationRequest({
          ...request,
          status: statusForRequest(finalMatches),
          updatedAt: new Date().toISOString(),
        });

        const offerMatches = await getMatchesForOffer(offer.id);
        const nextOfferStatus = statusForOffer(
          offerMatches.map((entry) => (entry.id === updatedMatch.id ? updatedMatch : entry))
        );
        if (nextOfferStatus !== offer.status) {
          await putDonorOffer({ ...offer, status: nextOfferStatus, updatedAt: new Date().toISOString() });
        }
      }

      notify("success", "Delivery details saved and shared with the family.");
      onSaved();
    } catch {
      notify("error", "That didn't save. Try again.");
      submitLock.current = false;
    } finally {
      setSubmitting(false);
    }
  }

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
        aria-labelledby="fulfillment-form-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl2 bg-chalk p-6 shadow-card-hover animate-scale-in"
      >
        <div className="flex items-start justify-between">
          <h2 id="fulfillment-form-title" className="font-display text-xl font-semibold text-ink">
            Confirm {method ? DELIVERY_METHOD_LABEL[method].toLowerCase() : "delivery"} details
          </h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 text-graphite hover:bg-ink/5">
            <X size={20} />
          </button>
        </div>

        {request.deliveryInfo && (
          <div className="mt-3 flex items-start gap-2.5 rounded-md border border-ink/15 bg-white/60 px-4 py-3 text-sm">
            <MapPin size={16} className="mt-0.5 flex-shrink-0 text-graphite" aria-hidden="true" />
            <div>
              <p className="font-medium text-ink">{request.deliveryInfo.recipientName}</p>
              {method === "shipping" && (
                <p className="text-graphite">
                  {request.deliveryInfo.addressLine1}
                  {request.deliveryInfo.addressLine2 ? `, ${request.deliveryInfo.addressLine2}` : ""}, {request.deliveryInfo.city},{" "}
                  {request.deliveryInfo.provinceState} {request.deliveryInfo.postalCode}
                </p>
              )}
              <p className="mt-1 text-xs text-graphite">
                Family requested: {method ? DELIVERY_METHOD_LABEL[method] : "Not set"}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {method === "shipping" && (
            <>
              <FormField label="Shipping instructions" htmlFor="shippingInstructions" hint="Anything the family should know about the shipment.">
                <textarea
                  id="shippingInstructions"
                  rows={2}
                  className={inputClass}
                  value={shippingInstructions}
                  onChange={(event) => setShippingInstructions(event.target.value)}
                />
              </FormField>
              <FormField label="Tracking information (optional)" htmlFor="trackingInfo">
                <input id="trackingInfo" className={inputClass} value={trackingInfo} onChange={(event) => setTrackingInfo(event.target.value)} />
              </FormField>
            </>
          )}

          {method === "local_dropoff" && (
            <>
              <FormField label="Drop-off address or location" htmlFor="dropoffLocation">
                <input
                  ref={firstFieldRef}
                  id="dropoffLocation"
                  className={inputClass}
                  value={dropoffLocation}
                  onChange={(event) => setDropoffLocation(event.target.value)}
                />
              </FormField>
              <FormField label="Available times" htmlFor="dropoffAvailableTimes">
                <input
                  id="dropoffAvailableTimes"
                  className={inputClass}
                  value={dropoffAvailableTimes}
                  onChange={(event) => setDropoffAvailableTimes(event.target.value)}
                />
              </FormField>
              <FormField label="Contact person" htmlFor="dropoffContactPerson">
                <input
                  id="dropoffContactPerson"
                  className={inputClass}
                  value={dropoffContactPerson}
                  onChange={(event) => setDropoffContactPerson(event.target.value)}
                />
              </FormField>
              <FormField label="Additional instructions (optional)" htmlFor="dropoffInstructions">
                <textarea
                  id="dropoffInstructions"
                  rows={2}
                  className={inputClass}
                  value={dropoffInstructions}
                  onChange={(event) => setDropoffInstructions(event.target.value)}
                />
              </FormField>
            </>
          )}

          {method === "pickup" && (
            <>
              <FormField label="Pickup location" htmlFor="pickupLocation">
                <input
                  ref={firstFieldRef}
                  id="pickupLocation"
                  className={inputClass}
                  value={pickupLocation}
                  onChange={(event) => setPickupLocation(event.target.value)}
                />
              </FormField>
              <FormField label="Pickup schedule" htmlFor="pickupSchedule">
                <input id="pickupSchedule" className={inputClass} value={pickupSchedule} onChange={(event) => setPickupSchedule(event.target.value)} />
              </FormField>
              <FormField label="Contact details" htmlFor="pickupContactDetails">
                <input
                  id="pickupContactDetails"
                  className={inputClass}
                  value={pickupContactDetails}
                  onChange={(event) => setPickupContactDetails(event.target.value)}
                />
              </FormField>
            </>
          )}

          <FormField label="Estimated arrival date (optional)" htmlFor="estimatedArrivalDate">
            <input
              id="estimatedArrivalDate"
              type="date"
              className={inputClass}
              value={estimatedArrivalDate}
              onChange={(event) => setEstimatedArrivalDate(event.target.value)}
            />
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : match.status === "in_transit" ? "Update delivery details" : "Mark as in transit"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
