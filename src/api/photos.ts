import { apiError, getSupabase, requireUserId } from './client';
import type { Database } from './database.types';
import { normalizeRotation, type PhotoRotation } from '../lib/rotation';
import { removeStorageObjects, uploadTimelinePhoto } from './storage';

type PhotoRow = Database['public']['Tables']['photos']['Row'];

export interface Photo {
  id: string;
  storagePath: string;
  capturedAt: string;
  locationLabel: string | null;
  uploadedBy: string;
  isMilestone: boolean;
  rotation: PhotoRotation;
  createdAt: string;
}

export interface PhotoCursor {
  capturedAt: string;
  id: string;
}

export interface PhotoPage {
  photos: Photo[];
  nextCursor: PhotoCursor | null;
}

export interface NewPhoto {
  file: Blob;
  capturedAt: Date;
  locationLabel?: string | null;
  rotation?: PhotoRotation;
}

export interface PhotoMetaUpdate {
  capturedAt?: Date;
  locationLabel?: string | null;
  isMilestone?: boolean;
  rotation?: PhotoRotation;
}

export type HardDeleteStep = 'storage' | 'database';

export class HardDeleteError extends Error {
  readonly step: HardDeleteStep;

  constructor(step: HardDeleteStep, cause: Error) {
    super(
      step === 'storage'
        ? `Nothing was deleted. ${cause.message}`
        : `The file was removed, but the photo record could not be deleted. Try again. ${cause.message}`,
    );
    this.name = 'HardDeleteError';
    this.step = step;
  }
}

function toPhoto(row: PhotoRow): Photo {
  return {
    id: row.id,
    storagePath: row.storage_path,
    capturedAt: row.captured_at,
    locationLabel: row.location_label,
    uploadedBy: row.uploaded_by,
    isMilestone: row.is_milestone,
    rotation: normalizeRotation(row.rotation),
    createdAt: row.created_at,
  };
}

function cleanLabel(label: string | null | undefined): string | null {
  const trimmed = label?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

/** Newest first, keyset-paginated on (captured_at DESC, id DESC). */
export async function listPhotos({
  cursor = null,
  limit = 30,
}: { cursor?: PhotoCursor | null; limit?: number } = {}): Promise<PhotoPage> {
  let query = getSupabase()
    .from('photos')
    .select('*')
    .order('captured_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit + 1);

  if (cursor) {
    const at = `"${cursor.capturedAt}"`;
    query = query.or(`captured_at.lt.${at},and(captured_at.eq.${at},id.lt.${cursor.id})`);
  }

  const { data, error } = await query;
  if (error) throw apiError('Could not load the timeline', error);

  const rows = data.slice(0, limit);
  const last = rows[rows.length - 1];
  return {
    photos: rows.map(toPhoto),
    nextCursor: data.length > limit && last ? { capturedAt: last.captured_at, id: last.id } : null,
  };
}

/** Uploads the compressed file, then inserts the row; removes the file again if the insert fails. */
export async function createPhoto({ file, capturedAt, locationLabel, rotation }: NewPhoto): Promise<Photo> {
  const userId = await requireUserId();
  const storagePath = `photos/${crypto.randomUUID()}.jpg`;

  await uploadTimelinePhoto(file, storagePath);

  const { data, error } = await getSupabase()
    .from('photos')
    .insert({
      storage_path: storagePath,
      captured_at: capturedAt.toISOString(),
      location_label: cleanLabel(locationLabel),
      uploaded_by: userId,
      rotation: normalizeRotation(rotation),
    })
    .select('*')
    .single();

  if (error) {
    await removeStorageObjects([storagePath]).catch(() => undefined);
    throw apiError('Could not save the photo', error);
  }
  return toPhoto(data);
}

export async function updatePhotoMeta(id: string, update: PhotoMetaUpdate): Promise<Photo> {
  const patch: Database['public']['Tables']['photos']['Update'] = {};
  if (update.capturedAt) patch.captured_at = update.capturedAt.toISOString();
  if (update.locationLabel !== undefined) patch.location_label = cleanLabel(update.locationLabel);
  if (update.isMilestone !== undefined) patch.is_milestone = update.isMilestone;
  if (update.rotation !== undefined) patch.rotation = normalizeRotation(update.rotation);

  const { data, error } = await getSupabase().from('photos').update(patch).eq('id', id).select('*').single();
  if (error) throw apiError('Could not update the photo', error);
  return toPhoto(data);
}

/** Storage object first, then the row (notes cascade). Removing an already-missing object succeeds, so retries are safe. */
export async function hardDeletePhoto(id: string, storagePath: string): Promise<void> {
  try {
    await removeStorageObjects([storagePath]);
  } catch (error) {
    throw new HardDeleteError('storage', error as Error);
  }

  const { error } = await getSupabase().from('photos').delete().eq('id', id);
  if (error) throw new HardDeleteError('database', apiError('Delete failed', error));
}
