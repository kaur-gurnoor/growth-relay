import { Scan } from "./types";
import { sizeForHeight } from "./sizes";
import { sortScansByDate } from "./growth";

export type ScanPhotos = {
  front: string;
  side: string;
  back?: string;
};

export type RawMeasurement = {
  heightCm: number;
  chestCm: number;
  waistCm: number;
  inseamCm: number;
  size: ReturnType<typeof sizeForHeight>;
};

function jitter(base: number, spread: number): number {
  return base + (Math.random() * spread * 2 - spread);
}

async function getMockMeasurements(
  photos: ScanPhotos,
  history: Scan[]
): Promise<RawMeasurement> {
  await new Promise((resolve) => setTimeout(resolve, 1400));

  const ordered = sortScansByDate(history);
  const previous = ordered[ordered.length - 1];
  const precision = photos.back ? 0.6 : 1;

  const heightCm = previous
    ? jitter(previous.heightCm + 1.1, 0.4 * precision)
    : jitter(104, 3 * precision);

  const chestCm = heightCm * 0.29 + jitter(0, 0.6 * precision);
  const waistCm = heightCm * 0.27 + jitter(0, 0.6 * precision);
  const inseamCm = heightCm * 0.44 + jitter(0, 0.7 * precision);

  return {
    heightCm: Math.round(heightCm * 10) / 10,
    chestCm: Math.round(chestCm * 10) / 10,
    waistCm: Math.round(waistCm * 10) / 10,
    inseamCm: Math.round(inseamCm * 10) / 10,
    size: sizeForHeight(heightCm),
  };
}

export async function getLiveMeasurements(
  photos: ScanPhotos,
  history: Scan[]
): Promise<RawMeasurement> {
  const response = await fetch(process.env.SNAPMEASURE_API_URL as string, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.SNAPMEASURE_API_KEY}`,
    },
    body: JSON.stringify({ front_image: photos.front, side_image: photos.side, back_image: photos.back }),
  });

  if (!response.ok) {
    throw new Error(`SnapMeasure API responded with ${response.status}`);
  }

  const data = await response.json();

  return {
    heightCm: data.height_cm,
    chestCm: data.chest_cm,
    waistCm: data.waist_cm,
    inseamCm: data.inseam_cm,
    size: sizeForHeight(data.height_cm),
  };
}

export async function getMeasurements(
  photos: ScanPhotos,
  history: Scan[]
): Promise<RawMeasurement> {
  return getMockMeasurements(photos, history);
}

