import { apiError, getSupabase } from './client';

const BUCKET = 'timeline';

export async function uploadTimelinePhoto(file: Blob, path: string): Promise<void> {
  const { error } = await getSupabase()
    .storage.from(BUCKET)
    .upload(path, file, { contentType: 'image/jpeg', upsert: false, cacheControl: '3600' });
  if (error) throw apiError('Upload failed', error);
}

/** Returns a map of storage path -> signed URL. Paths that fail to sign are omitted. */
export async function getSignedUrls(paths: string[], ttlSeconds: number): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  if (paths.length === 0) return urls;
  const { data, error } = await getSupabase().storage.from(BUCKET).createSignedUrls(paths, ttlSeconds);
  if (error) throw apiError('Could not load photos', error);
  for (const item of data) {
    if (item.path && item.signedUrl && !item.error) urls.set(item.path, item.signedUrl);
  }
  return urls;
}

export async function removeStorageObjects(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await getSupabase().storage.from(BUCKET).remove(paths);
  if (error) throw apiError('Could not remove the stored file', error);
}
