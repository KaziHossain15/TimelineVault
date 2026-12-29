import exifr from 'exifr';
import { parseExifDateTime } from './dates';

export interface CaptureTags {
  DateTimeOriginal?: unknown;
  OffsetTimeOriginal?: unknown;
  CreateDate?: unknown;
  OffsetTime?: unknown;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

/** Picks the capture moment from raw (unrevived) EXIF tags. */
export function capturedAtFromTags(tags: CaptureTags | null | undefined): Date | null {
  if (!tags) return null;
  return (
    parseExifDateTime(asString(tags.DateTimeOriginal), asString(tags.OffsetTimeOriginal) ?? asString(tags.OffsetTime)) ??
    parseExifDateTime(asString(tags.CreateDate), asString(tags.OffsetTime))
  );
}

/**
 * Reads the capture time from the original file (JPEG, HEIC, PNG...). Must run before
 * HEIC conversion or compression, both of which drop metadata. Returns null when absent.
 */
export async function readCapturedAt(file: Blob): Promise<Date | null> {
  try {
    const tags = (await exifr.parse(file, {
      pick: ['DateTimeOriginal', 'OffsetTimeOriginal', 'CreateDate', 'OffsetTime'],
      reviveValues: false,
    })) as CaptureTags | undefined;
    return capturedAtFromTags(tags);
  } catch {
    return null;
  }
}
