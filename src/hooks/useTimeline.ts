import { useCallback, useMemo, useRef } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { hardDeletePhoto, listPhotos, updatePhotoMeta, type Photo, type PhotoCursor, type PhotoMetaUpdate } from '../api/photos';
import { getSignedUrls } from '../api/storage';
import { queryKeys, SIGNED_URL_STALE_MS, SIGNED_URL_TTL_SECONDS } from './queryKeys';

export const PAGE_SIZE = 30;

export interface TimelinePhoto extends Photo {
  url: string | null;
}

interface TimelinePage {
  photos: TimelinePhoto[];
  nextCursor: PhotoCursor | null;
}

async function fetchPage(cursor: PhotoCursor | null): Promise<TimelinePage> {
  const page = await listPhotos({ cursor, limit: PAGE_SIZE });
  const urls = await getSignedUrls(
    page.photos.map((photo) => photo.storagePath),
    SIGNED_URL_TTL_SECONDS,
  );
  return {
    nextCursor: page.nextCursor,
    photos: page.photos.map((photo) => ({ ...photo, url: urls.get(photo.storagePath) ?? null })),
  };
}

export function useTimeline() {
  const query = useInfiniteQuery({
    queryKey: queryKeys.timeline,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: null as PhotoCursor | null,
    getNextPageParam: (last) => last.nextCursor,
    staleTime: SIGNED_URL_STALE_MS,
    refetchInterval: SIGNED_URL_STALE_MS,
    refetchOnWindowFocus: true,
  });

  const photos = useMemo(() => query.data?.pages.flatMap((page) => page.photos) ?? [], [query.data]);

  // A broken image usually means its signed link expired (e.g. the laptop slept); refresh at most once a minute.
  const lastRefresh = useRef(0);
  const { refetch } = query;
  const onImageError = useCallback(() => {
    if (Date.now() - lastRefresh.current < 60_000) return;
    lastRefresh.current = Date.now();
    void refetch();
  }, [refetch]);

  return { ...query, photos, onImageError };
}

export function usePhotoActions() {
  const queryClient = useQueryClient();

  const updateMeta = useMutation({
    mutationFn: ({ id, update }: { id: string; update: PhotoMetaUpdate }) => updatePhotoMeta(id, update),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.timeline }),
  });

  const hardDelete = useMutation({
    mutationFn: ({ id, storagePath }: { id: string; storagePath: string }) => hardDeletePhoto(id, storagePath),
    onSuccess: (_data, { id }) => {
      queryClient.removeQueries({ queryKey: queryKeys.notes(id) });
      return queryClient.invalidateQueries({ queryKey: queryKeys.timeline });
    },
  });

  return { updateMeta, hardDelete };
}
