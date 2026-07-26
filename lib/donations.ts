import { ClothingSize, CommunityRequest } from "./types";

export const LBS_DIVERTED_PER_ITEM = 1.2;

export const COMMUNITY_REQUESTS: CommunityRequest[] = [
  {
    id: "req-oakwood-drive",
    size: "2T",
    requester: "Oakwood Family Shelter",
    kind: "drive",
    location: "Reading, PA",
    note: "Collecting warm layers for toddlers before the cold snap.",
  },
  {
    id: "req-marisol",
    size: "3T",
    requester: "The Alvarez family",
    kind: "family",
    location: "Reading, PA",
    note: "Twins just hit a growth spurt and skipped a size.",
  },
  {
    id: "req-northside",
    size: "4T",
    requester: "Northside Swap Circle",
    kind: "drive",
    location: "Wyomissing, PA",
    note: "Running a weekend clothing swap for four families.",
  },
  {
    id: "req-devon",
    size: "5T",
    requester: "The Okafor family",
    kind: "family",
    location: "Sinking Spring, PA",
    note: "Starting preschool and short on everyday basics.",
  },
  {
    id: "req-birchlane",
    size: "6",
    requester: "Birch Lane Elementary Closet",
    kind: "drive",
    location: "Reading, PA",
    note: "Keeps a free clothing closet stocked for students.",
  },
  {
    id: "req-tam",
    size: "7",
    requester: "The Tamminen family",
    kind: "family",
    location: "West Reading, PA",
    note: "Their son grew two sizes over the summer.",
  },
  {
    id: "req-hopeclosets",
    size: "8",
    requester: "Hope Closets Berks County",
    kind: "drive",
    location: "Reading, PA",
    note: "Restocking before the school year starts.",
  },
  {
    id: "req-priya",
    size: "10",
    requester: "The Chandran family",
    kind: "family",
    location: "Wyomissing, PA",
    note: "Looking for everyday clothes ahead of a growth spurt.",
  },
];

export function findMatches(size: ClothingSize): CommunityRequest[] {
  return COMMUNITY_REQUESTS.filter((request) => request.size === size);
}
