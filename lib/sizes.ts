import { ClothingSize } from "./types";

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
