const EXIF_DATE_TIME = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/;
const EXIF_OFFSET = /^([+-])(\d{2}):?(\d{2})$/;

/** Offset string like "+05:30" -> minutes east of UTC, or null if absent/invalid. */
export function parseExifOffset(offset: string | null | undefined): number | null {
  const match = offset?.trim().match(EXIF_OFFSET);
  if (!match) return null;
  const [, sign, hours, minutes] = match;
  const total = Number(hours) * 60 + Number(minutes);
  if (total > 14 * 60) return null;
  return sign === '-' ? -total : total;
}

/**
 * EXIF "YYYY:MM:DD HH:MM:SS" -> Date. Uses the EXIF offset when present,
 * otherwise interprets the wall-clock time in the uploader's browser time zone.
 */
export function parseExifDateTime(raw: string | null | undefined, offset?: string | null): Date | null {
  const match = raw?.trim().match(EXIF_DATE_TIME);
  if (!match) return null;
  const [year, month, day, hour, minute, second] = match.slice(1).map((part) => Number(part ?? 0)) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) {
    return null;
  }

  const offsetMinutes = parseExifOffset(offset);
  const date =
    offsetMinutes === null
      ? new Date(year, month - 1, day, hour, minute, second)
      : new Date(Date.UTC(year, month - 1, day, hour, minute, second) - offsetMinutes * 60_000);

  if (Number.isNaN(date.getTime())) return null;
  if (offsetMinutes === null && date.getDate() !== day) return null;
  return date;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Date -> "YYYY-MM-DDTHH:MM" in local time, for <input type="datetime-local">. */
export function toDateTimeLocalValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "YYYY-MM-DDTHH:MM" (local) -> Date, or null when empty/invalid. */
export function fromDateTimeLocalValue(value: string): Date | null {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number) as [number, number, number, number, number];
  const date = new Date(year, month - 1, day, hour, minute);
  return Number.isNaN(date.getTime()) || date.getDate() !== day ? null : date;
}

export interface MonthSection<T> {
  key: string;
  label: string;
  items: T[];
}

function monthParts(iso: string, timeZone?: string): { year: string; month: string } {
  const parts = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: '2-digit', timeZone }).formatToParts(
    new Date(iso),
  );
  return {
    year: parts.find((part) => part.type === 'year')?.value ?? '0000',
    month: parts.find((part) => part.type === 'month')?.value ?? '01',
  };
}

export function monthLabel(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', timeZone }).format(new Date(iso));
}

/** Groups already-sorted items into consecutive Month Sections in the viewer's time zone. */
export function groupByMonth<T>(items: T[], getIso: (item: T) => string, timeZone?: string): MonthSection<T>[] {
  const sections: MonthSection<T>[] = [];
  for (const item of items) {
    const iso = getIso(item);
    const { year, month } = monthParts(iso, timeZone);
    const key = `${year}-${month}`;
    const current = sections[sections.length - 1];
    if (current && current.key === key) {
      current.items.push(item);
    } else {
      sections.push({ key, label: monthLabel(iso, timeZone), items: [item] });
    }
  }
  return sections;
}

export function formatCapturedAt(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(iso));
}

export function formatDay(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone }).format(new Date(iso));
}
