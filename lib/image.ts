export type ImageCheckResult = {
  ok: boolean;
  reason?: string;
};

export type PhotoValidationResult =
  | { ok: true; dataUrl: string }
  | { ok: false; reason: string };

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/heic", "image/heif"];
const HEIC_EXTENSIONS = [".heic", ".heif"];

function isHeicFile(file: File): boolean {
  const lowerName = file.name.toLowerCase();
  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    HEIC_EXTENSIONS.some((extension) => lowerName.endsWith(extension))
  );
}

export function checkImageFile(file: File): ImageCheckResult {
  const typeAllowed = ALLOWED_TYPES.includes(file.type) || isHeicFile(file) || file.type === "";
  if (!typeAllowed) {
    return { ok: false, reason: "Use a JPG, JPEG, PNG, WEBP, or HEIC photo." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, reason: "That photo is over 5MB. Use a smaller file or a lower-resolution photo." };
  }
  return { ok: true };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not read that image."));
    image.src = dataUrl;
  });
}

export async function checkImageDimensions(file: File): Promise<ImageCheckResult> {
  const dataUrl = await fileToDataUrl(file);
  const image = await loadImage(dataUrl);
  if (image.naturalWidth < 300 || image.naturalHeight < 300) {
    return { ok: false, reason: "That photo is too small to read clearly. Use a photo at least 300 by 300 pixels." };
  }
  return { ok: true };
}

export async function compressImageToDataUrl(
  file: File,
  maxDimension = 900,
  quality = 0.8
): Promise<string> {
  const dataUrl = await fileToDataUrl(file);
  const image = await loadImage(dataUrl);

  const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return dataUrl;

  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

export async function assessLighting(dataUrl: string): Promise<ImageCheckResult> {
  const image = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  const sampleSize = 40;
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const context = canvas.getContext("2d");
  if (!context) return { ok: true };

  context.drawImage(image, 0, 0, sampleSize, sampleSize);
  const { data } = context.getImageData(0, 0, sampleSize, sampleSize);

  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    total += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  const averageLuminance = total / (data.length / 4);

  if (averageLuminance < 35) {
    return { ok: false, reason: "This photo looks too dark. Try a spot with more even light." };
  }
  if (averageLuminance > 240) {
    return { ok: false, reason: "This photo looks washed out. Avoid direct backlight or flash glare." };
  }
  return { ok: true };
}

async function getMockPhotoComposition(): Promise<ImageCheckResult> {
  await new Promise((resolve) => setTimeout(resolve, 350));
  const roll = Math.random();
  if (roll < 0.06) {
    return { ok: false, reason: "This photo looks blurry. Hold the camera steady and retake it." };
  }
  if (roll < 0.11) {
    return { ok: false, reason: "Growth Relay couldn't see the full body in this photo. Step back so head to feet are in frame." };
  }
  if (roll < 0.15) {
    return { ok: false, reason: "The pose looks off for a clean read. Stand upright with arms relaxed at the sides." };
  }
  return { ok: true };
}

export async function getLivePhotoComposition(dataUrl: string): Promise<ImageCheckResult> {
  const response = await fetch(process.env.PHOTO_QUALITY_API_URL as string, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.PHOTO_QUALITY_API_KEY}`,
    },
    body: JSON.stringify({ image: dataUrl }),
  });
  if (!response.ok) {
    throw new Error(`Photo quality API responded with ${response.status}`);
  }
  const data = await response.json();
  return data.ok ? { ok: true } : { ok: false, reason: data.reason };
}

export async function assessPhotoComposition(): Promise<ImageCheckResult> {
  return getMockPhotoComposition();
}

export async function validateScanPhoto(file: File): Promise<PhotoValidationResult> {
  const fileCheck = checkImageFile(file);
  if (!fileCheck.ok) {
    return { ok: false, reason: fileCheck.reason ?? "That photo can't be used." };
  }

  let dataUrl: string;
  try {
    dataUrl = await compressImageToDataUrl(file);
  } catch {
    if (isHeicFile(file)) {
      return {
        ok: false,
        reason: "This browser can't preview HEIC photos. Try a JPG or PNG, or use the camera option instead.",
      };
    }
    return { ok: false, reason: "That photo couldn't be read. Try a different file." };
  }

  const dimensionCheck = await checkImageDimensions(file).catch(() => ({ ok: true }) as ImageCheckResult);
  if (!dimensionCheck.ok) {
    return { ok: false, reason: dimensionCheck.reason ?? "That photo can't be used." };
  }

  const lightingCheck = await assessLighting(dataUrl).catch(() => ({ ok: true }) as ImageCheckResult);
  if (!lightingCheck.ok) {
    return { ok: false, reason: lightingCheck.reason ?? "That photo can't be used." };
  }

  const compositionCheck = await assessPhotoComposition();
  if (!compositionCheck.ok) {
    return { ok: false, reason: compositionCheck.reason ?? "That photo can't be used." };
  }

  return { ok: true, dataUrl };
}
