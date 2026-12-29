export const PHRASE_SESSION_KEY = 'vault_phrase_ok';

/** Must match scripts/setup.sh: NFC, lowercase, all whitespace removed. */
export function normalizePhrase(phrase: string): string {
  return phrase.normalize('NFC').toLowerCase().replace(/\s+/gu, '');
}

export async function hashPhrase(phrase: string): Promise<string> {
  const bytes = new TextEncoder().encode(normalizePhrase(phrase));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function phraseMatches(input: string, expectedHash: string): Promise<boolean> {
  if (!normalizePhrase(input)) return false;
  return (await hashPhrase(input)) === expectedHash.trim().toLowerCase();
}
