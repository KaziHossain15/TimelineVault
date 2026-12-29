export const queryKeys = {
  timeline: ['timeline'] as const,
  notes: (photoId: string) => ['notes', photoId] as const,
  signedUrl: (storagePath: string) => ['signed-url', storagePath] as const,
};

/** Signed links last an hour; refetch them well before they expire. */
export const SIGNED_URL_TTL_SECONDS = 60 * 60;
export const SIGNED_URL_STALE_MS = 45 * 60 * 1000;
