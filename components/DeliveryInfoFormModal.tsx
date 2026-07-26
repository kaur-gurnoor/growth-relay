"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import Button from "./ui/Button";
import DeliveryInfoFields, { deliveryInfoToDraft, DeliveryInfoDraft } from "./DeliveryInfoFields";
import { useToast } from "./ToastProvider";
import { putDonationRequest } from "@/lib/db";
import { deliveryInfoSchema, sanitizeText } from "@/lib/validation";
import { DonationRequest } from "@/lib/types";

type DeliveryInfoFormModalProps = {
  request: DonationRequest;
  onClose: () => void;
  onSaved: (request: DonationRequest) => void;
};

export default function DeliveryInfoFormModal({ request, onClose, onSaved }: DeliveryInfoFormModalProps) {
  const { notify } = useToast();
  const submitLock = useRef(false);
  const [draft, setDraft] = useState<DeliveryInfoDraft>(deliveryInfoToDraft(request.deliveryInfo));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting || submitLock.current) return;

    const parsed = deliveryInfoSchema.safeParse({
      recipientName: sanitizeText(draft.recipientName),
      addressLine1: sanitizeText(draft.addressLine1),
      addressLine2: draft.addressLine2 ? sanitizeText(draft.addressLine2) : undefined,
      city: sanitizeText(draft.city),
      provinceState: sanitizeText(draft.provinceState),
      postalCode: sanitizeText(draft.postalCode),
      deliveryMethod: draft.deliveryMethod || undefined,
      contactMethod: draft.contactMethod || undefined,
      contactEmail: draft.contactEmail ? sanitizeText(draft.contactEmail) : undefined,
      contactPhone: draft.contactPhone ? sanitizeText(draft.contactPhone) : undefined,
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fieldErrors[String(issue.path[0])] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    submitLock.current = true;
    try {
      const updated: DonationRequest = {
        ...request,
        deliveryInfo: {
          ...parsed.data,
          addressLine2: parsed.data.addressLine2 || undefined,
          contactEmail: parsed.data.contactEmail || undefined,
          contactPhone: parsed.data.contactPhone || undefined,
          updatedAt: new Date().toISOString(),
        },
        updatedAt: new Date().toISOString(),
      };
      await putDonationRequest(updated);
      notify("success", "Delivery information updated.");
      onSaved(updated);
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
        aria-labelledby="delivery-form-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl2 bg-chalk p-6 shadow-card-hover animate-scale-in"
      >
        <div className="flex items-start justify-between">
          <h2 id="delivery-form-title" className="font-display text-xl font-semibold text-ink">
            Delivery information for {request.childName}
          </h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 text-graphite hover:bg-ink/5">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <DeliveryInfoFields value={draft} onChange={setDraft} errors={errors} />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Save delivery information"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
