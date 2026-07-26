export type ClothingSize =
  | "12M"
  | "18M"
  | "2T"
  | "3T"
  | "4T"
  | "5T"
  | "6"
  | "7"
  | "8"
  | "10"
  | "12"
  | "14";

export type Scan = {
  id: string;
  capturedAt: string;
  heightCm: number;
  chestCm: number;
  waistCm: number;
  inseamCm: number;
  size: ClothingSize;
};

export type OutgrowPrediction = {
  size: ClothingSize;
  ceilingHeightCm: number;
  predictedDate: string | null;
  growthRateCmPerMonth: number | null;
};

export type DonationRequest = {
  id: string;
  size: ClothingSize;
  requester: string;
  kind: "family" | "drive";
  location: string;
  note: string;
};

export type DonationMatch = {
  requestId: string;
  scanId: string;
  size: ClothingSize;
  matchedAt: string;
};
