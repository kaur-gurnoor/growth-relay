"use client";

import { useEffect, useRef, useState } from "react";
import { X, Upload } from "lucide-react";
import Button from "./ui/Button";
import FormField from "./ui/FormField";
import { inputClass } from "./ui/inputStyles";
import { useToast } from "./ToastProvider";
import { putChild } from "@/lib/db";
import { checkImageFile, checkImageDimensions, compressImageToDataUrl } from "@/lib/image";
import { childSchema, sanitizeText } from "@/lib/validation";
import { Child, ClothingSize, Gender, ShoeSize } from "@/lib/types";

const CLOTHING_SIZES: ClothingSize[] = ["12M", "18M", "2T", "3T", "4T", "5T", "6", "7", "8", "10", "12", "14"];
const SHOE_SIZES: ShoeSize[] = ["4C", "5C", "6C", "7C", "8C", "9C", "10C", "11C", "12C", "13C", "1Y", "2Y", "3Y", "4Y", "5Y", "6Y"];
const GENDERS: Gender[] = ["girl", "boy", "not specified"];

type ChildFormModalProps = {
  child?: Child;
  onClose: () => void;
  onSaved: (child: Child) => void;
};

export default function ChildFormModal({ child, onClose, onSaved }: ChildFormModalProps) {
  const { notify } = useToast();
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState(child?.fullName ?? "");
  const [age, setAge] = useState(child ? String(child.age) : "");
  const [gender, setGender] = useState<Gender | "">(child?.gender ?? "");
  const [clothingSize, setClothingSize] = useState<ClothingSize | "">(child?.clothingSize ?? "");
  const [shoeSize, setShoeSize] = useState<ShoeSize | "">(child?.shoeSize ?? "");
  const [notes, setNotes] = useState(child?.notes ?? "");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(child?.photoDataUrl);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const submitLock = useRef(false);

  useEffect(() => {
    firstFieldRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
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

    const parsed = childSchema.safeParse({
      fullName: sanitizeText(fullName),
      age: Number(age),
      gender: gender || undefined,
      clothingSize: clothingSize || undefined,
      shoeSize: shoeSize || undefined,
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
    try {
      const savedChild = await putChild({
        id: child?.id ?? crypto.randomUUID(),
        fullName: parsed.data.fullName,
        age: parsed.data.age,
        gender: parsed.data.gender,
        clothingSize: parsed.data.clothingSize,
        shoeSize: parsed.data.shoeSize,
        dateAdded: child?.dateAdded ?? now,
        notes: parsed.data.notes,
        photoDataUrl,
        createdAt: child?.createdAt ?? now,
        updatedAt: now,
      });
      notify("success", child ? "Record updated." : "Child added to your records.");
      onSaved(savedChild);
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
        aria-labelledby="child-form-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl2 bg-chalk p-6 shadow-card-hover animate-scale-in"
      >
        <div className="flex items-start justify-between">
          <h2 id="child-form-title" className="font-display text-xl font-semibold text-ink">
            {child ? "Edit child record" : "Add a child"}
          </h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 text-graphite hover:bg-ink/5">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <FormField label="Full name" htmlFor="fullName" error={errors.fullName} required>
            <input
              ref={firstFieldRef}
              id="fullName"
              className={inputClass}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              autoComplete="off"
            />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Age" htmlFor="age" error={errors.age} required>
              <input
                id="age"
                type="number"
                min={0}
                max={21}
                className={inputClass}
                value={age}
                onChange={(event) => setAge(event.target.value)}
              />
            </FormField>
            <FormField label="Gender (optional)" htmlFor="gender">
              <select id="gender" className={inputClass} value={gender} onChange={(event) => setGender(event.target.value as Gender)}>
                <option value="">Prefer not to say</option>
                {GENDERS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Clothing size" htmlFor="clothingSize" error={errors.clothingSize} required>
              <select
                id="clothingSize"
                className={inputClass}
                value={clothingSize}
                onChange={(event) => setClothingSize(event.target.value as ClothingSize)}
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
            <textarea
              id="notes"
              rows={3}
              className={inputClass}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </FormField>

          <FormField label="Profile photo (optional)" htmlFor="photo" error={photoError ?? undefined} hint="JPEG, PNG, or WEBP, up to 5MB.">
            <div className="flex items-center gap-3">
              {photoDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoDataUrl} alt="Preview of uploaded photo" className="h-14 w-14 rounded-full object-cover" />
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-ink/20 px-4 py-2 text-sm font-medium text-ink hover:bg-ink/5">
                <Upload size={15} aria-hidden="true" />
                {photoDataUrl ? "Replace photo" : "Upload photo"}
                <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handlePhotoChange} />
              </label>
            </div>
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving…" : child ? "Save changes" : "Add child"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
