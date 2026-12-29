import imageCompression, { type Options } from 'browser-image-compression';

export const MAX_WIDTH = 1600;
export const JPEG_QUALITY = 0.8;
const MAX_SIZE_MB = 9;

/**
 * browser-image-compression only limits the longest side, so translate "max width 1600px"
 * into the longest-side limit that yields that width for this image's aspect ratio.
 */
export function maxLongestSide(width: number, height: number): number {
  if (width <= MAX_WIDTH) return Math.max(width, height);
  return Math.round(Math.max(width, height) * (MAX_WIDTH / width));
}

export function compressionOptions(width: number, height: number): Options {
  return {
    maxWidthOrHeight: maxLongestSide(width, height),
    maxSizeMB: MAX_SIZE_MB,
    initialQuality: JPEG_QUALITY,
    fileType: 'image/jpeg',
    preserveExif: false,
    // The worker build would load its script from a CDN; keep everything local.
    useWebWorker: false,
  };
}

export async function readImageSize(blob: Blob): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(blob);
  try {
    return { width: bitmap.width, height: bitmap.height };
  } finally {
    bitmap.close();
  }
}

/** Resizes to at most 1600px wide and re-encodes as JPEG ~0.8, which drops all EXIF including GPS. */
export async function compressForUpload(source: Blob): Promise<Blob> {
  const { width, height } = await readImageSize(source);
  const file = source instanceof File ? source : new File([source], 'photo.jpg', { type: source.type || 'image/jpeg' });
  return imageCompression(file, compressionOptions(width, height));
}
