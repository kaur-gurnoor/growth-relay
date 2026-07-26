"use client";

import { useEffect, useRef, useState } from "react";
import { X, Upload, ShieldAlert, ShieldCheck } from "lucide-react";
import Button from "./ui/Button";
import FormField from "./ui/FormField";
import { inputClass } from "./ui/inputStyles";
import DeliveryInfoFields, { DeliveryInfoDraft, EMPTY_DELIVERY_DRAFT } from "./DeliveryInfoFields";
import { useToast } from "./ToastProvider";
import { getAllChildren, putDonationRequest } from "@/lib/db";
import { checkImageFile, checkImageDimensions, compressImageToDataUrl } from "@/lib/image";
import { estimateSizeFromPhoto } from "@/lib/sizeEstimate";
import { deliveryInfoSchema, donationRequestSchema, sanitizeText } from "@/lib/validation";
import { Child, ClothingSize, DonationRequest, ShoeSize, SizeEstimate } from "@/lib/types";

const CLOTHING_SIZES: ClothingSize[] = ["12M", "18M", "2T", "3T", "4T", "5T", "6", "7", "8", "10", "12", "14"];
const SHOE_SIZES: ShoeSize[] = ["4C", "5C", "6C", "7C", "8C", "9C", "10C", "11C", "12C", "13C", "1Y", "2Y", "3Y", "4Y", "5Y", "6Y"];

type DonationRequestFormModalProps = {
  initialChild?: Child;
  onClose: () => void;
  onSaved: (request: DonationRequest) => void;
};

export default function DonationRequestFormModal({ initialChild, onClose, onSaved }: DonationRequestFormModalProps) {
  const { notify } = useToast();
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const [savedChildren, setSavedChildren] = useState<Child[]>([]);
  const [childId, setChildId] = useState<string | undefined>(initialChild?.id);
  const [childName, setChildName] = useState(initialChild?.fullName ?? "");
  const [neededItems, setNeededItems] = useState("");
  const [clothingSize, setClothingSize] = useState<ClothingSize | "">(initialChild?.clothingSize ?? "");
  const [shoeSize, setShoeSize] = useState<ShoeSize | "">(initialChild?.shoeSize ?? "");
  const [notes, setNotes] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(initialChild?.photoDataUrl);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [deliveryDraft, setDeliveryDraft] = useState<DeliveryInfoDraft>(EMPTY_DELIVERY_DRAFT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deliveryErrors, setDeliveryErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [estimating, setEstimating] = useState(false);
  const [sizeEstimate, setSizeEstimate] = useState<SizeEstimate | null>(null);
  const submitLock = useRef(false);

  useEffect(() => {
    getAllChildren().then(setSavedChildren);
    firstFieldRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose]);

  async function runEstimate(photo: string, size: ClothingSize) {
    setEstimating(true);
    setSizeEstimate(null);
    try {
      const estimate = await estimateSizeFromPhoto(photo, size);
      setSizeEstimate(estimate);
    } finally {
      setEstimating(false);
    }
  }

  async function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setSizeEstimate(null);

    const typeCheck = checkImageFile(file);
    if (!typeCheck.ok) {
      setPhotoError(typeCheck.reason ?? "That photo can't be used.");
      return;
    }
    const dimensionCheck = await checkImageDimensions(file);
    if (!dimensionCheck.ok) {
      setPhotoError(dimensionCheck.reason ?? "That photo can't be used.");
      return;
    }

    const compressed = await compressImageToDataUrl(file);
    setPhotoDataUrl(compressed);
    if (clothingSize) runEstimate(compressed, clothingSize);
  }

  function handleClothingSizeChange(value: ClothingSize) {
    setClothingSize(value);
    if (photoDataUrl) runEstimate(photoDataUrl, value);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting || submitLock.current) return;

    const parsed = donationRequestSchema.safeParse({
      childName: sanitizeText(childName),
      neededItems: sanitizeText(neededItems),
      clothingSize: clothingSize || undefined,
      shoeSize: shoeSize || undefined,
      notes: notes ? sanitizeText(notes) : undefined,
    });

    const deliveryParsed = deliveryInfoSchema.safeParse({
      recipientName: sanitizeText(deliveryDraft.recipientName),
      addressLine1: sanitizeText(deliveryDraft.addressLine1),
      addressLine2: deliveryDraft.addressLine2 ? sanitizeText(deliveryDraft.addressLine2) : undefined,
      city: sanitizeText(deliveryDraft.city),
      provinceState: sanitizeText(deliveryDraft.provinceState),
      postalCode: sanitizeText(deliveryDraft.postalCode),
      deliveryMethod: deliveryDraft.deliveryMethod || undefined,
      contactMethod: deliveryDraft.contactMethod || undefined,
      contactEmail: deliveryDraft.contactEmail ? sanitizeText(deliveryDraft.contactEmail) : undefined,
      contactPhone: deliveryDraft.contactPhone ? sanitizeText(deliveryDraft.contactPhone) : undefined,
    });

    if (!parsed.success || !deliveryParsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error?.issues ?? []) {
        fieldErrors[String(issue.path[0])] = issue.message;
      }
      setErrors(fieldErrors);

      const deliveryFieldErrors: Record<string, string> = {};
      for (const issue of deliveryParsed.error?.issues ?? []) {
        deliveryFieldErrors[String(issue.path[0])] = issue.message;
      }
      setDeliveryErrors(deliveryFieldErrors);
      return;
    }

    setErrors({});
    setDeliveryErrors({});
    setSubmitting(true);
    submitLock.current = true;
    const now = new Date().toISOString();
    const request: DonationRequest = {
      id: crypto.randomUUID(),
      childId,
      childName: parsed.data.childName,
      neededItems: parsed.data.neededItems,
      clothingSize: parsed.data.clothingSize,
      shoeSize: parsed.data.shoeSize,
      notes: parsed.data.notes,
      photoDataUrl,
      status: "pending",
      sizeEstimate: sizeEstimate ?? undefined,
      deliveryInfo: {
        ...deliveryParsed.data,
        addressLine2: deliveryParsed.data.addressLine2 || undefined,
        contactEmail: deliveryParsed.data.contactEmail || undefined,
        contactPhone: deliveryParsed.data.contactPhone || undefined,
        updatedAt: now,
      },
      createdAt: now,
      updatedAt: now,
    };

    try {
      await putDonationRequest(request);
      notify("success", "Request submitted.");
      onSaved(request);
    } catch {
      notify("error", "That request didn't go through. Try again.");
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
        aria-labelledby="donation-form-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl2 bg-chalk p-6 shadow-card-hover animate-scale-in"
      >
        <div className="flex items-start justify-between">
          <h2 id="donation-form-title" className="font-display text-xl font-semibold text-ink">
            {initialChild ? `New request for ${initialChild.fullName}` : "New donation request"}
          </h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 text-graphite hover:bg-ink/5">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <FormField label="Who is this for" htmlFor="childName" error={errors.childName} required>
            <input
              ref={firstFieldRef}
              id="childName"
              className={inputClass}
              value={childName}
              onChange={(event) => {
                setChildName(event.target.value);
                if (childId && event.target.value !== savedChildren.find((child) => child.id === childId)?.fullName) {
                  setChildId(undefined);
                }
              }}
              placeholder="Child's first name"
              list="saved-children"
            />
            <datalist id="saved-children">
              {savedChildren.map((child) => (
                <option key={child.id} value={child.fullName} />
              ))}
            </datalist>
          </FormField>
          {savedChildren.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {savedChildren.map((child) => (
                <button
                  type="button"
                  key={child.id}
                  onClick={() => {
                    setChildId(child.id);
                    setChildName(child.fullName);
                    handleClothingSizeChange(child.clothingSize);
                    if (child.shoeSize) setShoeSize(child.shoeSize);
                  }}
                  className="rounded-full border border-ink/15 px-3 py-1 text-xs text-graphite hover:border-pine hover:text-pine"
                >
                  Fill from {child.fullName}
                </button>
              ))}
            </div>
          )}

          <FormField label="What's needed" htmlFor="neededItems" error={errors.neededItems} required hint="For example: winter coat and two pairs of pants.">
            <input
              id="neededItems"
              className={inputClass}
              value={neededItems}
              onChange={(event) => setNeededItems(event.target.value)}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Clothing size" htmlFor="clothingSize" error={errors.clothingSize} required>
              <select
                id="clothingSize"
                className={inputClass}
                value={clothingSize}
                onChange={(event) => handleClothingSizeChange(event.target.value as ClothingSize)}
              >
                <option value="">Select a size</option>
                {CLOTHING_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Shoe size (optional)" htmlFor="shoeSize">
              <select id="shoeSize" className={inputClass} value={shoeSize} onChange={(event) => setShoeSize(event.target.value as ShoeSize)}>
                <option value="">Select a size</option>
                {SHOE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField label="Notes (optional)" htmlFor="notes" error={errors.notes}>
            <textarea id="notes" rows={3} className={inputClass} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </FormField>

          <FormField
            label="Photo (optional)"
            htmlFor="photo"
            error={photoError ?? undefined}
            hint="A current photo helps Growth Relay cross-check the size you entered. JPEG, PNG, or WEBP, up to 5MB."
          >
            <div className="flex items-center gap-3">
              {photoDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoDataUrl} alt="Preview of uploaded photo" className="h-14 w-14 rounded-lg object-cover" />
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-ink/20 px-4 py-2 text-sm font-medium text-ink hover:bg-ink/5">
                <Upload size={15} aria-hidden="true" />
                {photoDataUrl ? "Replace photo" : "Upload photo"}
                <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handlePhotoChange} />
              </label>
            </div>
          </FormField>

          <DeliveryInfoFields value={deliveryDraft} onChange={setDeliveryDraft} errors={deliveryErrors} />

          {estimating && <p className="font-mono text-xs text-graphite">Checking the photo against the size you entered…</p>}

          {sizeEstimate && !estimating && (
            <div
              className={`flex items-start gap-2.5 rounded-md border px-4 py-3 text-sm ${
                sizeEstimate.mismatchWithEntered ? "border-marigold/40 bg-marigold/10 text-ink" : "border-pine/30 bg-pine/10 text-pine"
              }`}
            >
              {sizeEstimate.mismatchWithEntered ? (
                <ShieldAlert size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
              ) : (
                <ShieldCheck size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
              )}
              <div>
                <p className="font-medium">
                  {sizeEstimate.mismatchWithEntered
                    ? `The photo looks closer to size ${sizeEstimate.estimatedSize}, not ${clothingSize}.`
                    : `The photo lines up with size ${clothingSize}.`}
                </p>
                <p className="mt-0.5 text-xs opacity-80">
                  {Math.round(sizeEstimate.confidence * 100)}% confidence. This is an automated
                  estimate from a photo, not a substitute for measuring, use your judgment.
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit request"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
