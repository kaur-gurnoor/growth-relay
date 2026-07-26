import { Child, DonationMatch, DonationRequest, DonationRequestStatus, DonorOffer, DonorOfferStatus, FulfillmentDetails } from "./types";

export type MatchCandidate = {
  score: number;
  reasons: string[];
};

const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "for", "of", "to", "with", "in", "on",
  "pair", "pairs", "some", "any", "needs", "need", "needed", "please",
]);

function wordsFrom(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
  );
}

function normalizedLocation(location?: string): string {
  return (location ?? "").trim().toLowerCase();
}

export function scoreMatch(
  request: DonationRequest,
  offer: DonorOffer,
  child: Child | undefined
): MatchCandidate | null {
  if (offer.status !== "available") return null;

  const reasons: string[] = [];
  let score = 0;

  const clothingSizeMatch = Boolean(offer.clothingSize) && offer.clothingSize === request.clothingSize;
  if (!clothingSizeMatch) {
    return null;
  }
  score += 50;
  reasons.push(`Clothing size ${request.clothingSize} matches exactly`);

  if (offer.shoeSize && request.shoeSize && offer.shoeSize === request.shoeSize) {
    score += 15;
    reasons.push(`Shoe size ${request.shoeSize} also matches`);
  }

  if (child && (offer.ageMin !== undefined || offer.ageMax !== undefined)) {
    const min = offer.ageMin ?? 0;
    const max = offer.ageMax ?? 21;
    if (child.age >= min && child.age <= max) {
      score += 15;
      reasons.push(`${child.fullName}'s age (${child.age}) fits the donor's ${min}–${max} range`);
    } else {
      score -= 10;
    }
  }

  const requestWords = wordsFrom(request.neededItems);
  const offerWords = wordsFrom(offer.itemDescription);
  const overlap = [...requestWords].filter((word) => offerWords.has(word));
  if (overlap.length > 0) {
    score += Math.min(overlap.length * 8, 20);
    reasons.push(`Both mention "${overlap[0]}"`);
  }

  const requestLocation = normalizedLocation(request.deliveryInfo?.city);
  const offerLocation = normalizedLocation(offer.location);
  if (requestLocation && offerLocation) {
    if (requestLocation === offerLocation || offerLocation.includes(requestLocation) || requestLocation.includes(offerLocation)) {
      score += 10;
      reasons.push(`Both are near ${offer.location}`);
    }
  } else if (offerLocation) {
    reasons.push(`Donor is located in ${offer.location}`);
  }

  return { score: Math.max(0, Math.min(100, score)), reasons };
}

export type ScoredOffer = { offer: DonorOffer; score: number; reasons: string[] };
export type ScoredRequest = { request: DonationRequest; score: number; reasons: string[] };

export function findOfferCandidates(
  request: DonationRequest,
  offers: DonorOffer[],
  children: Child[]
): ScoredOffer[] {
  const child = children.find((candidate) => candidate.id === request.childId);
  return offers
    .map((offer) => {
      const result = scoreMatch(request, offer, child);
      return result ? { offer, score: result.score, reasons: result.reasons } : null;
    })
    .filter((entry): entry is ScoredOffer => entry !== null)
    .sort((a, b) => b.score - a.score);
}

export function findRequestCandidates(
  offer: DonorOffer,
  requests: DonationRequest[],
  children: Child[]
): ScoredRequest[] {
  return requests
    .filter((request) => request.status === "pending")
    .map((request) => {
      const child = children.find((candidate) => candidate.id === request.childId);
      const result = scoreMatch(request, offer, child);
      return result ? { request, score: result.score, reasons: result.reasons } : null;
    })
    .filter((entry): entry is ScoredRequest => entry !== null)
    .sort((a, b) => b.score - a.score);
}

export const LBS_DIVERTED_PER_ITEM = 1.2;

export const AUTO_MATCH_SCORE_THRESHOLD = 50;

export function buildMatch(request: DonationRequest, offer: DonorOffer, score: number, reasons: string[]): DonationMatch {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    donationRequestId: request.id,
    donorOfferId: offer.id,
    matchScore: score,
    matchReasons: reasons,
    status: "awaiting_approval",
    createdAt: now,
    updatedAt: now,
  };
}

export function acceptMatch(match: DonationMatch): DonationMatch {
  const now = new Date().toISOString();
  return { ...match, status: "accepted", acceptedAt: now, updatedAt: now };
}

export function declineMatch(match: DonationMatch): DonationMatch {
  return { ...match, status: "declined", updatedAt: new Date().toISOString() };
}

export function markMatchInTransit(match: DonationMatch, fulfillment: FulfillmentDetails): DonationMatch {
  return { ...match, status: "in_transit", fulfillment, updatedAt: new Date().toISOString() };
}

export function completeMatch(match: DonationMatch): DonationMatch {
  const now = new Date().toISOString();
  return { ...match, status: "completed", completedAt: now, updatedAt: now };
}

export function statusForRequest(matches: DonationMatch[]): DonationRequestStatus {
  if (matches.some((match) => match.status === "completed")) return "completed";
  if (matches.some((match) => match.status === "in_transit")) return "in_transit";
  if (matches.some((match) => match.status === "accepted")) return "accepted";
  if (matches.some((match) => match.status === "awaiting_approval")) return "awaiting_approval";
  return "pending";
}

export function statusForOffer(matches: DonationMatch[]): DonorOfferStatus {
  if (matches.some((match) => match.status === "completed")) return "completed";
  if (matches.some((match) => match.status === "in_transit")) return "in_transit";
  if (matches.some((match) => match.status === "accepted")) return "accepted";
  if (matches.some((match) => match.status === "awaiting_approval")) return "reserved";
  return "available";
}
