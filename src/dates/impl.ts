import type { DatePattern } from './index.js';

function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

function pad4(n: number): string {
  return n.toString().padStart(4, '0');
}

export function formatDate(date: Date, pattern: DatePattern, timeZone: string): string {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = fmt.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';

  const year = parseInt(get('year'), 10);
  const month = parseInt(get('month'), 10);
  const day = parseInt(get('day'), 10);
  const hour = parseInt(get('hour'), 10);
  const minute = parseInt(get('minute'), 10);

  switch (pattern) {
    case 'yyyy-MM-dd':
      return `${pad4(year)}-${pad2(month)}-${pad2(day)}`;
    case 'dd/MM/yyyy':
      return `${pad2(day)}/${pad2(month)}/${pad4(year)}`;
    case 'MMM d, yyyy': {
      const monthFmt = new Intl.DateTimeFormat('en-US', { timeZone, month: 'short' });
      const monthName = monthFmt.format(date);
      return `${monthName} ${day}, ${pad4(year)}`;
    }
    case 'yyyy-MM-dd HH:mm':
      return `${pad4(year)}-${pad2(month)}-${pad2(day)} ${pad2(hour)}:${pad2(minute)}`;
    default:
      // TypeScript exhaustiveness check
      const _exhaustive: never = pattern;
      throw new Error(`Unknown pattern: ${_exhaustive}`);
  }
}

export function parseIsoDate(s: string): Date | null {
  if (typeof s !== 'string') return null;

  // Check for YYYY-MM-DD format
  const dateOnlyMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    const year = parseInt(dateOnlyMatch[1]!, 10);
    const month = parseInt(dateOnlyMatch[2]!, 10);
    const day = parseInt(dateOnlyMatch[3]!, 10);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      return null;
    }
    return date;
  }

  // Check for full ISO 8601 with Z or offset (e.g., 2024-01-15T12:30:00Z or 2024-01-15T12:30:00+05:30)
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})?$/);
  if (!isoMatch) {
    return null;
  }

  const timestamp = Date.parse(s);
  if (isNaN(timestamp)) return null;

  const date = new Date(timestamp);
  // Verify it's a valid date
  if (isNaN(date.getTime())) return null;

  return date;
}

export function toZonedParts(
  date: Date,
  timeZone: string
): { year: number; month: number; day: number; hour: number; minute: number } {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = fmt.formatToParts(date);
  const get = (type: string) => {
    const part = parts.find((p) => p.type === type);
    return parseInt(part?.value ?? '0', 10);
  };

  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
  };
}