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

export type ShoeSize =
  | "4C" | "5C" | "6C" | "7C" | "8C" | "9C" | "10C"
  | "11C" | "12C" | "13C"
  | "1Y" | "2Y" | "3Y" | "4Y" | "5Y" | "6Y";

export type ScanSource = "camera" | "upload";

export type Scan = {
  id: string;
  childId: string;
  capturedAt: string;
  heightCm: number;
  chestCm: number;
  waistCm: number;
  inseamCm: number;
  size: ClothingSize;
  estimatedShoeSize?: ShoeSize;
  confidence?: number;
  photoDataUrl?: string;
  sidePhotoDataUrl?: string;
  backPhotoDataUrl?: string;
  source?: ScanSource;
  notes?: string;
};

export type OutgrowPrediction = {
  size: ClothingSize;
  ceilingHeightCm: number;
  predictedDate: string | null;
  growthRateCmPerMonth: number | null;
};

export type CommunityRequest = {
  id: string;
  size: ClothingSize;
  requester: string;
  kind: "family" | "drive";
  location: string;
  note: string;
};

export type Gender = "girl" | "boy" | "not specified";

export type Child = {
  id: string;
  fullName: string;
  age: number;
  gender?: Gender;
  clothingSize: ClothingSize;
  shoeSize?: ShoeSize;
  dateAdded: string;
  notes?: string;
  photoDataUrl?: string;
  createdAt: string;
  updatedAt: string;
};

export type DonationRequestStatus = "pending" | "matched" | "fulfilled" | "cancelled";

export type SizeEstimate = {
  estimatedSize: ClothingSize;
  confidence: number;
  mismatchWithEntered: boolean;
};

export type DonationRequest = {
  id: string;
  childId?: string;
  childName: string;
  neededItems: string;
  clothingSize: ClothingSize;
  shoeSize?: ShoeSize;
  notes?: string;
  photoDataUrl?: string;
  status: DonationRequestStatus;
  sizeEstimate?: SizeEstimate;
  createdAt: string;
  updatedAt: string;
};
