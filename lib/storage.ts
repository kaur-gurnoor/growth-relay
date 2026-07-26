import { DonationMatch, Scan } from "./types";

const SCANS_KEY = "growth-relay:scans";
const MATCHES_KEY = "growth-relay:matches";

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function loadScans(): Scan[] {
  return readJSON<Scan[]>(SCANS_KEY, []);
}

export function saveScan(scan: Scan): Scan[] {
  const scans = [...loadScans(), scan];
  writeJSON(SCANS_KEY, scans);
  return scans;
}

export function loadMatches(): DonationMatch[] {
  return readJSON<DonationMatch[]>(MATCHES_KEY, []);
}

export function saveMatch(match: DonationMatch): DonationMatch[] {
  const matches = [...loadMatches(), match];
  writeJSON(MATCHES_KEY, matches);
  return matches;
}
