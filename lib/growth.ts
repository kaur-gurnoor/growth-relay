import { Scan, OutgrowPrediction } from "./types";
import { ceilingForSize, sizeForHeight } from "./sizes";

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const DAYS_PER_MONTH = 30.437;

export function sortScansByDate(scans: Scan[]): Scan[] {
  return [...scans].sort(
    (a, b) => new Date(a.capturedAt).getTime() - new Date(b.capturedAt).getTime()
  );
}

export function growthRateCmPerMonth(scans: Scan[]): number | null {
  const ordered = sortScansByDate(scans);
  if (ordered.length < 2) return null;

  const first = ordered[0];
  const last = ordered[ordered.length - 1];
  const days = (new Date(last.capturedAt).getTime() - new Date(first.capturedAt).getTime()) / MS_PER_DAY;
  if (days <= 0) return null;

  const months = days / DAYS_PER_MONTH;
  const cmGained = last.heightCm - first.heightCm;
  return cmGained / months;
}

export function predictOutgrow(scans: Scan[]): OutgrowPrediction | null {
  const ordered = sortScansByDate(scans);
  if (ordered.length === 0) return null;

  const latest = ordered[ordered.length - 1];
  const currentSize = sizeForHeight(latest.heightCm);
  const ceilingHeightCm = ceilingForSize(currentSize);
  const rate = growthRateCmPerMonth(scans);

  if (rate === null || rate <= 0) {
    return {
      size: currentSize,
      ceilingHeightCm,
      predictedDate: null,
      growthRateCmPerMonth: rate,
    };
  }

  const cmRemaining = ceilingHeightCm - latest.heightCm;
  if (cmRemaining <= 0) {
    return {
      size: currentSize,
      ceilingHeightCm,
      predictedDate: latest.capturedAt,
      growthRateCmPerMonth: rate,
    };
  }

  const monthsRemaining = cmRemaining / rate;
  const daysRemaining = monthsRemaining * DAYS_PER_MONTH;
  const predictedDate = new Date(
    new Date(latest.capturedAt).getTime() + daysRemaining * MS_PER_DAY
  ).toISOString();

  return {
    size: currentSize,
    ceilingHeightCm,
    predictedDate,
    growthRateCmPerMonth: rate,
  };
}
