import { describe, expect, it } from 'vitest';
import { hashPhrase, normalizePhrase, phraseMatches } from './phrase';

describe('normalizePhrase', () => {
  it('ignores case and all whitespace', () => {
    expect(normalizePhrase('  Our First\tDate \n')).toBe('ourfirstdate');
  });

  it('normalizes composed and decomposed accents the same way', () => {
    expect(normalizePhrase('Cafe\u0301')).toBe(normalizePhrase('Caf\u00e9'));
  });
});

describe('hashPhrase', () => {
  it('produces the SHA-256 hex of the normalized phrase', async () => {
    // printf 'ourfirstdate' | shasum -a 256
    expect(await hashPhrase('Our First Date')).toBe('e399986d90bc6c528aac6428edb47f6264e84e1ddb0f96e8557770f40ef54ad0');
  });

  it('matches scripts/setup.sh for non-ASCII phrases', async () => {
    expect(await hashPhrase('  Our Anniversary Café 2026 ')).toBe(
      '267e08af814f2773bb64e296d32d5df3ef03b5807d2967ddeee6b94956aad5d9',
    );
  });
});

describe('phraseMatches', () => {
  it('accepts the phrase regardless of case and spacing', async () => {
    const expected = await hashPhrase('our first date');
    expect(await phraseMatches('OUR FIRST DATE', expected)).toBe(true);
    expect(await phraseMatches('ourfirstdate', expected.toUpperCase())).toBe(true);
  });

  it('rejects wrong or empty phrases', async () => {
    const expected = await hashPhrase('our first date');
    expect(await phraseMatches('our second date', expected)).toBe(false);
    expect(await phraseMatches('   ', await hashPhrase(''))).toBe(false);
  });
});
