import { describe, expect, it } from 'vitest';
import { capturedAtFromTags } from './exif';

describe('capturedAtFromTags', () => {
  it('prefers DateTimeOriginal with OffsetTimeOriginal', () => {
    const date = capturedAtFromTags({
      DateTimeOriginal: '2026:02:14 20:00:00',
      OffsetTimeOriginal: '+01:00',
      CreateDate: '2020:01:01 00:00:00',
    });
    expect(date?.toISOString()).toBe('2026-02-14T19:00:00.000Z');
  });

  it('falls back to OffsetTime when OffsetTimeOriginal is missing', () => {
    const date = capturedAtFromTags({ DateTimeOriginal: '2026:02:14 20:00:00', OffsetTime: '+02:00' });
    expect(date?.toISOString()).toBe('2026-02-14T18:00:00.000Z');
  });

  it('falls back to CreateDate when DateTimeOriginal is unusable', () => {
    const date = capturedAtFromTags({ DateTimeOriginal: '0000:00:00 00:00:00', CreateDate: '2026:02:14 20:00:00', OffsetTime: '+00:00' });
    expect(date?.toISOString()).toBe('2026-02-14T20:00:00.000Z');
  });

  it('returns null when no capture time exists (screenshots, forwarded images)', () => {
    expect(capturedAtFromTags(undefined)).toBeNull();
    expect(capturedAtFromTags({})).toBeNull();
    expect(capturedAtFromTags({ DateTimeOriginal: new Date() })).toBeNull();
  });
});
