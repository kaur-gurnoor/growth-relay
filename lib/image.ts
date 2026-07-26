export type ImageCheckResult = {
  ok: boolean;
  reason?: string;
};

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function checkImageFile(file: File): ImageCheckResult {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { ok: false, reason: "Use a JPEG, PNG, or WEBP photo." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, reason: "That photo is over 5MB. Use a smaller file or a lower-resolution photo." };
  }
  return { ok: true };
}

export async function checkImageDimensions(file: File): Promise<ImageCheckResult> {
  const dataUrl = await fileToDataUrl(file);
  const dimensions = await loadImageDimensions(dataUrl);
  if (dimensions.width < 300 || dimensions.height < 300) {
    return { ok: false, reason: "That photo is too small to read clearly. Use a photo at least 300 by 300 pixels." };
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

function loadImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error("Could not read that image."));
    image.src = dataUrl;
  });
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

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not read that image."));
    image.src = dataUrl;
  });
}
