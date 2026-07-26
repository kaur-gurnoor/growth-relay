"use client";

import { Lock } from "lucide-react";
import FormField from "./ui/FormField";
import { inputClass } from "./ui/inputStyles";
import { ContactMethod, DeliveryInfo, DeliveryMethod } from "@/lib/types";

export type DeliveryInfoDraft = {
  recipientName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  provinceState: string;
  postalCode: string;
  deliveryMethod: DeliveryMethod | "";
  contactMethod: ContactMethod | "";
  contactEmail: string;
  contactPhone: string;
};

export const EMPTY_DELIVERY_DRAFT: DeliveryInfoDraft = {
  recipientName: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  provinceState: "",
  postalCode: "",
  deliveryMethod: "",
  contactMethod: "",
  contactEmail: "",
  contactPhone: "",
};

const DELIVERY_METHOD_OPTIONS: { value: DeliveryMethod; label: string }[] = [
  { value: "shipping", label: "Shipping" },
  { value: "local_dropoff", label: "Local drop-off" },
  { value: "pickup", label: "Pickup arrangement" },
];

const CONTACT_METHOD_OPTIONS: { value: ContactMethod; label: string }[] = [
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone number" },
  { value: "in_app_message", label: "In-app messaging" },
];

export function deliveryInfoToDraft(info?: DeliveryInfo): DeliveryInfoDraft {
  if (!info) return EMPTY_DELIVERY_DRAFT;
  return {
    recipientName: info.recipientName,
    addressLine1: info.addressLine1,
    addressLine2: info.addressLine2 ?? "",
    city: info.city,
    provinceState: info.provinceState,
    postalCode: info.postalCode,
    deliveryMethod: info.deliveryMethod,
    contactMethod: info.contactMethod,
    contactEmail: info.contactEmail ?? "",
    contactPhone: info.contactPhone ?? "",
  };
}

type DeliveryInfoFieldsProps = {
  value: DeliveryInfoDraft;
  onChange: (value: DeliveryInfoDraft) => void;
  errors?: Record<string, string>;
};

export default function DeliveryInfoFields({ value, onChange, errors = {} }: DeliveryInfoFieldsProps) {
  function set<K extends keyof DeliveryInfoDraft>(key: K, next: DeliveryInfoDraft[K]) {
    onChange({ ...value, [key]: next });
  }

  return (
    <div className="rounded-xl2 border border-ink/15 bg-white/40 p-4">
      <div className="flex items-center gap-2">
        <Lock size={14} className="text-graphite" aria-hidden="true" />
        <h3 className="font-display text-sm font-semibold text-ink">Delivery information</h3>
      </div>
      <p className="mt-1 text-xs text-graphite">
        Kept private. This is never shown publicly, and only shared with a donor after you accept
        their match. You can update it anytime.
      </p>

      <div className="mt-4 space-y-4">
        <FormField label="Full recipient name" htmlFor="di-recipientName" error={errors.recipientName} required>
          <input
            id="di-recipientName"
            className={inputClass}
            value={value.recipientName}
            onChange={(event) => set("recipientName", event.target.value)}
          />
        </FormField>

        <FormField label="Address line 1" htmlFor="di-address1" error={errors.addressLine1} required>
          <input
            id="di-address1"
            className={inputClass}
            value={value.addressLine1}
            onChange={(event) => set("addressLine1", event.target.value)}
          />
        </FormField>

        <FormField label="Address line 2 (optional)" htmlFor="di-address2" error={errors.addressLine2}>
          <input
            id="di-address2"
            className={inputClass}
            value={value.addressLine2}
            onChange={(event) => set("addressLine2", event.target.value)}
          />
        </FormField>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="City" htmlFor="di-city" error={errors.city} required>
            <input id="di-city" className={inputClass} value={value.city} onChange={(event) => set("city", event.target.value)} />
          </FormField>
          <FormField label="Province / State" htmlFor="di-province" error={errors.provinceState} required>
            <input
              id="di-province"
              className={inputClass}
              value={value.provinceState}
              onChange={(event) => set("provinceState", event.target.value)}
            />
          </FormField>
        </div>

        <FormField label="Postal code / ZIP code" htmlFor="di-postal" error={errors.postalCode} required>
          <input
            id="di-postal"
            className={inputClass}
            value={value.postalCode}
            onChange={(event) => set("postalCode", event.target.value)}
          />
        </FormField>

        <FormField label="Preferred delivery method" htmlFor="di-method" error={errors.deliveryMethod} required>
          <select
            id="di-method"
            className={inputClass}
            value={value.deliveryMethod}
            onChange={(event) => set("deliveryMethod", event.target.value as DeliveryMethod)}
          >
            <option value="">Select a method</option>
            {DELIVERY_METHOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Preferred contact method" htmlFor="di-contact-method" error={errors.contactMethod} required>
          <select
            id="di-contact-method"
            className={inputClass}
            value={value.contactMethod}
            onChange={(event) => set("contactMethod", event.target.value as ContactMethod)}
          >
            <option value="">Select a method</option>
            {CONTACT_METHOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </FormField>

        {value.contactMethod === "email" && (
          <FormField label="Contact email" htmlFor="di-email" error={errors.contactEmail} required>
            <input
              id="di-email"
              type="email"
              className={inputClass}
              value={value.contactEmail}
              onChange={(event) => set("contactEmail", event.target.value)}
            />
          </FormField>
        )}

        {value.contactMethod === "phone" && (
          <FormField label="Contact phone number" htmlFor="di-phone" error={errors.contactPhone} required>
            <input
              id="di-phone"
              type="tel"
              className={inputClass}
              value={value.contactPhone}
              onChange={(event) => set("contactPhone", event.target.value)}
            />
          </FormField>
        )}
      </div>
    </div>
  );
}
