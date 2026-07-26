import { ClothingSize, ShoeSize } from "./types";

export const SIZE_CEILINGS: { size: ClothingSize; ceilingHeightCm: number }[] = [
  { size: "12M", ceilingHeightCm: 81 },
  { size: "18M", ceilingHeightCm: 86 },
  { size: "2T", ceilingHeightCm: 92 },
  { size: "3T", ceilingHeightCm: 99 },
  { size: "4T", ceilingHeightCm: 107 },
  { size: "5T", ceilingHeightCm: 114 },
  { size: "6", ceilingHeightCm: 122 },
  { size: "7", ceilingHeightCm: 128 },
  { size: "8", ceilingHeightCm: 135 },
  { size: "10", ceilingHeightCm: 145 },
  { size: "12", ceilingHeightCm: 155 },
  { size: "14", ceilingHeightCm: 163 },
];

export function sizeForHeight(heightCm: number): ClothingSize {
  const match = SIZE_CEILINGS.find((row) => heightCm <= row.ceilingHeightCm);
  return match ? match.size : "14";
}

export function ceilingForSize(size: ClothingSize): number {
  const row = SIZE_CEILINGS.find((row) => row.size === size);
  return row ? row.ceilingHeightCm : SIZE_CEILINGS[SIZE_CEILINGS.length - 1].ceilingHeightCm;
}

export function nextSize(size: ClothingSize): ClothingSize | null {
  const index = SIZE_CEILINGS.findIndex((row) => row.size === size);
  if (index === -1 || index === SIZE_CEILINGS.length - 1) return null;
  return SIZE_CEILINGS[index + 1].size;
}

const SHOE_SIZE_CEILINGS: { size: ShoeSize; ceilingHeightCm: number }[] = [
  { size: "4C", ceilingHeightCm: 78 },
  { size: "5C", ceilingHeightCm: 84 },
  { size: "6C", ceilingHeightCm: 90 },
  { size: "7C", ceilingHeightCm: 96 },
  { size: "8C", ceilingHeightCm: 102 },
  { size: "9C", ceilingHeightCm: 108 },
  { size: "10C", ceilingHeightCm: 114 },
  { size: "11C", ceilingHeightCm: 120 },
  { size: "12C", ceilingHeightCm: 126 },
  { size: "13C", ceilingHeightCm: 132 },
  { size: "1Y", ceilingHeightCm: 138 },
  { size: "2Y", ceilingHeightCm: 144 },
  { size: "3Y", ceilingHeightCm: 150 },
  { size: "4Y", ceilingHeightCm: 156 },
  { size: "5Y", ceilingHeightCm: 162 },
  { size: "6Y", ceilingHeightCm: 999 },
];

export function estimateShoeSizeForHeight(heightCm: number): ShoeSize {
  const match = SHOE_SIZE_CEILINGS.find((row) => heightCm <= row.ceilingHeightCm);
  return match ? match.size : "6Y";
}
