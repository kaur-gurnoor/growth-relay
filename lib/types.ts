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

export type DonationRequestStatus =
  | "pending"
  | "awaiting_approval"
  | "accepted"
  | "in_transit"
  | "completed"
  | "cancelled";

export type SizeEstimate = {
  estimatedSize: ClothingSize;
  confidence: number;
  mismatchWithEntered: boolean;
};

export type DeliveryMethod = "shipping" | "local_dropoff" | "pickup";
export type ContactMethod = "email" | "phone" | "in_app_message";

export type DeliveryInfo = {
  recipientName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  provinceState: string;
  postalCode: string;
  deliveryMethod: DeliveryMethod;
  contactMethod: ContactMethod;
  contactEmail?: string;
  contactPhone?: string;
  updatedAt: string;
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
  deliveryInfo?: DeliveryInfo;
  createdAt: string;
  updatedAt: string;
};

export type DonorOfferStatus = "available" | "reserved" | "accepted" | "in_transit" | "completed" | "withdrawn";

export type DonorOffer = {
  id: string;
  donorName: string;
  donorEmail?: string;
  donorPhone?: string;
  itemDescription: string;
  clothingSize?: ClothingSize;
  shoeSize?: ShoeSize;
  ageMin?: number;
  ageMax?: number;
  location?: string;
  photoDataUrl?: string;
  notes?: string;
  status: DonorOfferStatus;
  createdAt: string;
  updatedAt: string;
};

export type MatchStatus = "awaiting_approval" | "accepted" | "declined" | "in_transit" | "completed";

export type FulfillmentDetails = {
  trackingInfo?: string;
  shippingInstructions?: string;
  dropoffLocation?: string;
  dropoffAvailableTimes?: string;
  dropoffContactPerson?: string;
  dropoffInstructions?: string;
  pickupLocation?: string;
  pickupSchedule?: string;
  pickupContactDetails?: string;
  estimatedArrivalDate?: string;
  updatedAt: string;
};

export type DonationMatch = {
  id: string;
  donationRequestId: string;
  donorOfferId: string;
  matchScore: number;
  matchReasons: string[];
  status: MatchStatus;
  donorNotes?: string;
  createdAt: string;
  updatedAt: string;
  acceptedAt?: string;
  completedAt?: string;
  fulfillment?: FulfillmentDetails;
};
