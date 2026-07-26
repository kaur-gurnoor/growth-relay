import { ContactMethod, DeliveryMethod, DonationRequestStatus, DonorOfferStatus, MatchStatus } from "./types";

type Tone = "pine" | "marigold" | "berry" | "graphite";

export const REQUEST_STATUS_LABEL: Record<DonationRequestStatus, string> = {
  pending: "Pending",
  awaiting_approval: "Waiting for approval",
  accepted: "Accepted",
  in_transit: "In transit",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const REQUEST_STATUS_TONE: Record<DonationRequestStatus, Tone> = {
  pending: "graphite",
  awaiting_approval: "marigold",
  accepted: "pine",
  in_transit: "marigold",
  completed: "pine",
  cancelled: "berry",
};

export const MATCH_STATUS_LABEL: Record<MatchStatus, string> = {
  awaiting_approval: "Waiting for approval",
  accepted: "Accepted",
  declined: "Declined",
  in_transit: "In transit",
  completed: "Completed",
};

export const MATCH_STATUS_TONE: Record<MatchStatus, Tone> = {
  awaiting_approval: "marigold",
  accepted: "pine",
  declined: "berry",
  in_transit: "marigold",
  completed: "pine",
};

export const OFFER_STATUS_LABEL: Record<DonorOfferStatus, string> = {
  available: "Available",
  reserved: "Reserved for a pending match",
  accepted: "Accepted by a family",
  in_transit: "In transit",
  completed: "Completed",
  withdrawn: "Withdrawn",
};

export const OFFER_STATUS_TONE: Record<DonorOfferStatus, Tone> = {
  available: "pine",
  reserved: "marigold",
  accepted: "pine",
  in_transit: "marigold",
  completed: "pine",
  withdrawn: "graphite",
};

export const DELIVERY_METHOD_LABEL: Record<DeliveryMethod, string> = {
  shipping: "Shipping",
  local_dropoff: "Local drop-off",
  pickup: "Pickup arrangement",
};

export const CONTACT_METHOD_LABEL: Record<ContactMethod, string> = {
  email: "Email",
  phone: "Phone number",
  in_app_message: "In-app messaging",
};
