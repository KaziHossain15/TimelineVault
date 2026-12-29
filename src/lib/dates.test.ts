import { describe, expect, it } from 'vitest';
import {
  fromDateTimeLocalValue,
  groupByMonth,
  monthLabel,
  parseExifDateTime,
  parseExifOffset,
  toDateTimeLocalValue,
} from './dates';

describe('parseExifOffset', () => {
  it('parses signed offsets into minutes east of UTC', () => {
    expect(parseExifOffset('+05:30')).toBe(330);
    expect(parseExifOffset('-08:00')).toBe(-480);
    expect(parseExifOffset('+0100')).toBe(60);
  });

  it('rejects missing or malformed offsets', () => {
    expect(parseExifOffset(undefined)).toBeNull();
    expect(parseExifOffset('')).toBeNull();
    expect(parseExifOffset('05:30')).toBeNull();
    expect(parseExifOffset('+15:00')).toBeNull();
  });
});

describe('parseExifDateTime', () => {
  it('uses the EXIF offset when present', () => {
    expect(parseExifDateTime('2026:02:14 19:30:00', '+05:30')?.toISOString()).toBe('2026-02-14T14:00:00.000Z');
    expect(parseExifDateTime('2026:02:14 19:30:00', '-08:00')?.toISOString()).toBe('2026-02-15T03:30:00.000Z');
  });

  it('falls back to the browser time zone without an offset', () => {
    // Test runs in America/New_York (UTC-5 in February).
    expect(parseExifDateTime('2026:02:14 19:30:00')?.toISOString()).toBe('2026-02-15T00:30:00.000Z');
    // Summer time (UTC-4).
    expect(parseExifDateTime('2026:07:04 12:00:00')?.toISOString()).toBe('2026-07-04T16:00:00.000Z');
  });

  it('accepts sub-seconds and missing seconds', () => {
    expect(parseExifDateTime('2026:02:14 19:30:00.123', '+00:00')?.toISOString()).toBe('2026-02-14T19:30:00.000Z');
    expect(parseExifDateTime('2026:02:14 19:30', '+00:00')?.toISOString()).toBe('2026-02-14T19:30:00.000Z');
  });

  it('rejects blank, zeroed and impossible dates', () => {
    expect(parseExifDateTime(undefined)).toBeNull();
    expect(parseExifDateTime('    :  :     :  :  ')).toBeNull();
    expect(parseExifDateTime('0000:00:00 00:00:00')).toBeNull();
    expect(parseExifDateTime('2026:13:01 00:00:00')).toBeNull();
    expect(parseExifDateTime('2026:02:30 10:00:00')).toBeNull();
    expect(parseExifDateTime('2026-02-14')).toBeNull();
  });
});

describe('datetime-local helpers', () => {
  it('round-trips local wall-clock time', () => {
    const date = new Date(2026, 1, 14, 9, 5);
    const value = toDateTimeLocalValue(date);
    expect(value).toBe('2026-02-14T09:05');
    expect(fromDateTimeLocalValue(value)?.getTime()).toBe(date.getTime());
  });

  it('returns null for empty or invalid input', () => {
    expect(fromDateTimeLocalValue('')).toBeNull();
    expect(fromDateTimeLocalValue('2026-02-31T10:00')).toBeNull();
  });
});

describe('groupByMonth', () => {
  const photos = [
    { id: 'a', capturedAt: '2026-03-01T03:00:00Z' },
    { id: 'b', capturedAt: '2026-02-14T18:00:00Z' },
    { id: 'c', capturedAt: '2026-02-01T12:00:00Z' },
    { id: 'd', capturedAt: '2025-12-31T23:00:00Z' },
  ];

  it('groups consecutive items by month in the viewer time zone', () => {
    const sections = groupByMonth(photos, (photo) => photo.capturedAt, 'America/New_York');
    // 2026-03-01T03:00Z is still February 28 in New York.
    expect(sections.map((section) => [section.label, section.items.map((item) => item.id)])).toEqual([
      ['February 2026', ['a', 'b', 'c']],
      ['December 2025', ['d']],
    ]);
  });

  it('uses the given time zone for month boundaries', () => {
    const sections = groupByMonth(photos, (photo) => photo.capturedAt, 'Asia/Tokyo');
    expect(sections.map((section) => section.key)).toEqual(['2026-03', '2026-02', '2026-01']);
  });

  it('labels months in long form', () => {
    expect(monthLabel('2026-02-14T12:00:00Z', 'UTC')).toBe('February 2026');
  });
});
