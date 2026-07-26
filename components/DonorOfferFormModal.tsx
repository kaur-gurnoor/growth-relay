"use client";

import { useEffect, useRef, useState } from "react";
import { X, Upload } from "lucide-react";
import Button from "./ui/Button";
import FormField from "./ui/FormField";
import { inputClass } from "./ui/inputStyles";
import { useToast } from "./ToastProvider";
import { putDonorOffer } from "@/lib/db";
import { checkImageFile, checkImageDimensions, compressImageToDataUrl } from "@/lib/image";
import { donorOfferSchema, sanitizeText } from "@/lib/validation";
import { ClothingSize, DonorOffer, ShoeSize } from "@/lib/types";

const CLOTHING_SIZES: ClothingSize[] = ["12M", "18M", "2T", "3T", "4T", "5T", "6", "7", "8", "10", "12", "14"];
const SHOE_SIZES: ShoeSize[] = ["4C", "5C", "6C", "7C", "8C", "9C", "10C", "11C", "12C", "13C", "1Y", "2Y", "3Y", "4Y", "5Y", "6Y"];

type DonorOfferFormModalProps = {
  offer?: DonorOffer;
  onClose: () => void;
  onSaved: (offer: DonorOffer) => void;
};

export default function DonorOfferFormModal({ offer, onClose, onSaved }: DonorOfferFormModalProps) {
  const { notify } = useToast();
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const submitLock = useRef(false);

  const [donorName, setDonorName] = useState(offer?.donorName ?? "");
  const [donorEmail, setDonorEmail] = useState(offer?.donorEmail ?? "");
  const [donorPhone, setDonorPhone] = useState(offer?.donorPhone ?? "");
  const [itemDescription, setItemDescription] = useState(offer?.itemDescription ?? "");
  const [clothingSize, setClothingSize] = useState<ClothingSize | "">(offer?.clothingSize ?? "");
  const [shoeSize, setShoeSize] = useState<ShoeSize | "">(offer?.shoeSize ?? "");
  const [ageMin, setAgeMin] = useState(offer?.ageMin?.toString() ?? "");
  const [ageMax, setAgeMax] = useState(offer?.ageMax?.toString() ?? "");
  const [location, setLocation] = useState(offer?.location ?? "");
  const [notes, setNotes] = useState(offer?.notes ?? "");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(offer?.photoDataUrl);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    firstFieldRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose]);

  async function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoError(null);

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
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting || submitLock.current) return;

    const parsed = donorOfferSchema.safeParse({
      donorName: sanitizeText(donorName),
      donorEmail: donorEmail ? sanitizeText(donorEmail) : undefined,
      donorPhone: donorPhone ? sanitizeText(donorPhone) : undefined,
      itemDescription: sanitizeText(itemDescription),
      clothingSize: clothingSize || undefined,
      shoeSize: shoeSize || undefined,
      ageMin: ageMin ? Number(ageMin) : undefined,
      ageMax: ageMax ? Number(ageMax) : undefined,
      location: location ? sanitizeText(location) : undefined,
      notes: notes ? sanitizeText(notes) : undefined,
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
    const now = new Date().toISOString();
    const record: DonorOffer = {
      id: offer?.id ?? crypto.randomUUID(),
      donorName: parsed.data.donorName,
      donorEmail: parsed.data.donorEmail || undefined,
      donorPhone: parsed.data.donorPhone || undefined,
      itemDescription: parsed.data.itemDescription,
      clothingSize: parsed.data.clothingSize,
      shoeSize: parsed.data.shoeSize,
      ageMin: parsed.data.ageMin,
      ageMax: parsed.data.ageMax,
      location: parsed.data.location,
      photoDataUrl,
      notes: parsed.data.notes,
      status: offer?.status ?? "available",
      createdAt: offer?.createdAt ?? now,
      updatedAt: now,
    };

    try {
      await putDonorOffer(record);
      notify("success", offer ? "Offer updated." : "Offer listed. Growth Relay will surface matching requests.");
      onSaved(record);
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
        aria-labelledby="donor-offer-form-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl2 bg-chalk p-6 shadow-card-hover animate-scale-in"
      >
        <div className="flex items-start justify-between">
          <h2 id="donor-offer-form-title" className="font-display text-xl font-semibold text-ink">
            {offer ? "Edit donation offer" : "Offer an item to donate"}
          </h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 text-graphite hover:bg-ink/5">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <FormField label="Your name" htmlFor="donorName" error={errors.donorName} required>
            <input
              ref={firstFieldRef}
              id="donorName"
              className={inputClass}
              value={donorName}
              onChange={(event) => setDonorName(event.target.value)}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Email (optional)" htmlFor="donorEmail" error={errors.donorEmail}>
              <input id="donorEmail" type="email" className={inputClass} value={donorEmail} onChange={(event) => setDonorEmail(event.target.value)} />
            </FormField>
            <FormField label="Phone (optional)" htmlFor="donorPhone" error={errors.donorPhone}>
              <input id="donorPhone" type="tel" className={inputClass} value={donorPhone} onChange={(event) => setDonorPhone(event.target.value)} />
            </FormField>
          </div>

          <FormField
            label="What are you offering"
            htmlFor="itemDescription"
            error={errors.itemDescription}
            required
            hint="For example: winter coat, size 6, barely worn."
          >
            <input id="itemDescription" className={inputClass} value={itemDescription} onChange={(event) => setItemDescription(event.target.value)} />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Clothing size (optional)" htmlFor="offerClothingSize" error={errors.clothingSize}>
              <select id="offerClothingSize" className={inputClass} value={clothingSize} onChange={(event) => setClothingSize(event.target.value as ClothingSize)}>
                <option value="">Select a size</option>
                {CLOTHING_SIZES.map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Shoe size (optional)" htmlFor="offerShoeSize" error={errors.shoeSize}>
              <select id="offerShoeSize" className={inputClass} value={shoeSize} onChange={(event) => setShoeSize(event.target.value as ShoeSize)}>
                <option value="">Select a size</option>
                {SHOE_SIZES.map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Fits ages from (optional)" htmlFor="ageMin" error={errors.ageMin}>
              <input id="ageMin" type="number" min={0} max={21} className={inputClass} value={ageMin} onChange={(event) => setAgeMin(event.target.value)} />
            </FormField>
            <FormField label="Fits ages up to (optional)" htmlFor="ageMax" error={errors.ageMax}>
              <input id="ageMax" type="number" min={0} max={21} className={inputClass} value={ageMax} onChange={(event) => setAgeMax(event.target.value)} />
            </FormField>
          </div>

          <FormField label="General area (optional)" htmlFor="location" error={errors.location} hint="City or neighborhood, used only to suggest nearby matches.">
            <input id="location" className={inputClass} value={location} onChange={(event) => setLocation(event.target.value)} />
          </FormField>

          <FormField label="Notes (optional)" htmlFor="offerNotes" error={errors.notes}>
            <textarea id="offerNotes" rows={3} className={inputClass} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </FormField>

          <FormField
            label="Photo (optional)"
            htmlFor="offerPhoto"
            error={photoError ?? undefined}
            hint="A current photo of the item. JPEG, PNG, or WEBP, up to 5MB."
          >
            <div className="flex items-center gap-3">
              {photoDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoDataUrl} alt="Preview of uploaded photo" className="h-14 w-14 rounded-lg object-cover" />
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-ink/20 px-4 py-2 text-sm font-medium text-ink hover:bg-ink/5">
                <Upload size={15} aria-hidden="true" />
                {photoDataUrl ? "Replace photo" : "Upload photo"}
                <input id="offerPhoto" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handlePhotoChange} />
              </label>
            </div>
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : offer ? "Save changes" : "List this item"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
