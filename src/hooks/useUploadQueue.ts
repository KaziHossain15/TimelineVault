import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createPhoto } from '../api/photos';
import { compressForUpload, readImageSize } from '../lib/compress';
import { fromDateTimeLocalValue, toDateTimeLocalValue } from '../lib/dates';
import { readCapturedAt } from '../lib/exif';
import { convertHeicToJpeg, isHeic } from '../lib/heic';
import type { PhotoRotation } from '../lib/rotation';
import { queryKeys } from './queryKeys';

export type UploadStatus = 'preparing' | 'ready' | 'uploading' | 'done' | 'failed';

export interface UploadItem {
  id: string;
  name: string;
  status: UploadStatus;
  previewUrl: string | null;
  /** Capture time found in the file's EXIF, if any. */
  exifCapturedAt: Date | null;
  /** datetime-local value; prefilled from EXIF, required when EXIF is missing. */
  dateValue: string;
  location: string;
  rotation: PhotoRotation;
  error: string | null;
}

interface Internal {
  file: File;
  source: Blob | null;
}

export function useUploadQueue() {
  const queryClient = useQueryClient();
  const [items, setItems] = useState<UploadItem[]>([]);
  const internals = useRef(new Map<string, Internal>());
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const patch = useCallback((id: string, update: Partial<UploadItem>) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...update } : item)));
  }, []);

  useEffect(() => {
    const map = internals.current;
    return () => {
      for (const item of itemsRef.current) if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      map.clear();
    };
  }, []);

  const prepare = useCallback(
    async (id: string) => {
      const internal = internals.current.get(id);
      if (!internal) return;
      patch(id, { status: 'preparing', error: null });
      try {
        const exifCapturedAt = await readCapturedAt(internal.file);
        const source = isHeic(internal.file) ? await convertHeicToJpeg(internal.file) : internal.file;
        await readImageSize(source);
        internal.source = source;
        patch(id, {
          status: 'ready',
          exifCapturedAt,
          dateValue: exifCapturedAt ? toDateTimeLocalValue(exifCapturedAt) : '',
          previewUrl: URL.createObjectURL(source),
        });
      } catch {
        patch(id, { status: 'failed', error: 'This file can’t be read as a photo.' });
      }
    },
    [patch],
  );

  const addFiles = useCallback(
    async (files: Iterable<File>) => {
      const added: UploadItem[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/') && !isHeic(file)) continue;
        const id = crypto.randomUUID();
        internals.current.set(id, { file, source: null });
        added.push({
          id,
          name: file.name,
          status: 'preparing',
          previewUrl: null,
          exifCapturedAt: null,
          dateValue: '',
          location: '',
          rotation: 0,
          error: null,
        });
      }
      setItems((current) => [...current, ...added]);
      for (const item of added) await prepare(item.id);
    },
    [prepare],
  );

  const remove = useCallback((id: string) => {
    setItems((current) => {
      const item = current.find((entry) => entry.id === id);
      if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl);
      return current.filter((entry) => entry.id !== id);
    });
    internals.current.delete(id);
  }, []);

  const uploadOne = useCallback(
    async (item: UploadItem): Promise<boolean> => {
      const internal = internals.current.get(item.id);
      const capturedAt = fromDateTimeLocalValue(item.dateValue);
      if (!internal?.source || !capturedAt) return false;
      patch(item.id, { status: 'uploading', error: null });
      try {
        const compressed = await compressForUpload(internal.source);
        await createPhoto({ file: compressed, capturedAt, locationLabel: item.location, rotation: item.rotation });
        patch(item.id, { status: 'done' });
        return true;
      } catch (error) {
        patch(item.id, { status: 'failed', error: (error as Error).message });
        return false;
      }
    },
    [patch],
  );

  const runUploads = useCallback(
    async (targets: UploadItem[]) => {
      let uploaded = 0;
      for (const item of targets) if (await uploadOne(item)) uploaded += 1;
      if (uploaded > 0) await queryClient.invalidateQueries({ queryKey: queryKeys.timeline });
    },
    [queryClient, uploadOne],
  );

  const uploadAll = useCallback(
    () => runUploads(itemsRef.current.filter((item) => item.status === 'ready')),
    [runUploads],
  );

  const retry = useCallback(
    async (id: string) => {
      const item = itemsRef.current.find((entry) => entry.id === id);
      if (!item) return;
      if (!internals.current.get(id)?.source) {
        await prepare(id);
        return;
      }
      await runUploads([item]);
    },
    [prepare, runUploads],
  );

  return { items, addFiles, patch, remove, uploadAll, retry };
}

export function hasValidDate(item: UploadItem): boolean {
  return fromDateTimeLocalValue(item.dateValue) !== null;
}
