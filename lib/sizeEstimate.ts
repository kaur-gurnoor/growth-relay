import { ClothingSize, SizeEstimate } from "./types";
import { SIZE_CEILINGS } from "./sizes";

const SIZE_ORDER: ClothingSize[] = SIZE_CEILINGS.map((row) => row.size);

function neighborSize(size: ClothingSize, offset: number): ClothingSize {
  const index = SIZE_ORDER.indexOf(size);
  const nextIndex = Math.min(Math.max(index + offset, 0), SIZE_ORDER.length - 1);
  return SIZE_ORDER[nextIndex];
}

async function getMockSizeEstimate(
  photoDataUrl: string,
  enteredSize: ClothingSize,
  additionalPhotoCount: number
): Promise<SizeEstimate> {
  await new Promise((resolve) => setTimeout(resolve, 1100));

  const mismatchChance = Math.max(0.05, 0.15 - additionalPhotoCount * 0.04);
  const roll = Math.random();
  let estimatedSize: ClothingSize = enteredSize;
  if (roll < mismatchChance) {
    estimatedSize = neighborSize(enteredSize, -1);
  } else if (roll > 1 - mismatchChance) {
    estimatedSize = neighborSize(enteredSize, 1);
  }

  const confidenceBoost = Math.min(additionalPhotoCount * 0.05, 0.1);
  const confidence = Math.min(0.99, Math.round((0.7 + Math.random() * 0.25 + confidenceBoost) * 100) / 100);

  return {
    estimatedSize,
    confidence,
    mismatchWithEntered: estimatedSize !== enteredSize,
  };
}

export async function getLiveSizeEstimate(
  photoDataUrl: string,
  enteredSize: ClothingSize
): Promise<SizeEstimate> {
  const response = await fetch(process.env.SIZE_VISION_API_URL as string, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.SIZE_VISION_API_KEY}`,
    },
    body: JSON.stringify({ image: photoDataUrl }),
  });

  if (!response.ok) {
    throw new Error(`Size vision API responded with ${response.status}`);
  }

  const data = await response.json();
  const estimatedSize = data.estimated_size as ClothingSize;

  return {
    estimatedSize,
    confidence: data.confidence,
    mismatchWithEntered: estimatedSize !== enteredSize,
  };
}

export async function estimateSizeFromPhoto(
  photoDataUrl: string,
  enteredSize: ClothingSize,
  additionalPhotoCount = 0
): Promise<SizeEstimate> {
  return getMockSizeEstimate(photoDataUrl, enteredSize, additionalPhotoCount);
}
