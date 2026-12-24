import { DatePattern, FormatDate, ParseIsoDate, ToZonedParts } from './index.js';

export const formatDate: FormatDate = (date: Date, pattern: DatePattern, timeZone: string): string => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const p: Record<string, string> = {};
  for (const part of parts) {
    p[part.type] = part.value;
  }

  const monthShort = new Intl.DateTimeFormat('en-US', { timeZone, month: 'short' }).format(date);

  switch (pattern) {
    case 'yyyy-MM-dd':
      return `${p.year}-${p.month}-${p.day}`;
    case 'dd/MM/yyyy':
      return `${p.day}/${p.month}/${p.year}`;
    case 'MMM d, yyyy':
      return `${monthShort} ${parseInt(p.day || '0', 10)}, ${p.year}`;
    case 'yyyy-MM-dd HH:mm':
      return `${p.year}-${p.month}-${p.day} ${(p.hour === '24' ? '00' : p.hour) || '00'}:${p.minute || '00'}`;
    default:
      throw new Error(`Unsupported pattern: ${pattern}`);
  }
};

export const parseIsoDate: ParseIsoDate = (s: string): Date | null => {
  if (typeof s !== 'string' || !s) return null;
  const date = new Date(s);
  if (isNaN(date.getTime())) return null;

  // Validate format YYYY-MM-DD for simple dates
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const parts = s.split('-').map(part => parseInt(part, 10));
    const [y, m, d] = parts;
    if (y === undefined || m === undefined || d === undefined || m < 1 || m > 12 || d < 1 || d > 31) return null;
    const testDate = new Date(Date.UTC(y, m - 1, d));
    if (testDate.getUTCFullYear() !== y || testDate.getUTCMonth() !== m - 1 || testDate.getUTCDate() !== d) return null;
  } else {
    // Basic check for other allowed formats if we want strictness, 
    // but the test expects null for 2024/01/15.
    // The browser/Node's Date() constructor parses 2024/01/15 as valid.
    // We need to enforce strict ISO 8601 (YYYY-MM-DD, T, Z/offset)
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(s)) return null;
  }
  
  return date;
};

export const toZonedParts: ToZonedParts = (date: Date, timeZone: string) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const p: Record<string, string> = {};
  for (const part of parts) {
    p[part.type] = part.value;
  }
  
  return {
    year: parseInt(p.year || '0', 10),
    month: parseInt(p.month || '0', 10),
    day: parseInt(p.day || '0', 10),
    hour: parseInt((p.hour === '24' ? '0' : p.hour) || '0', 10),
    minute: parseInt(p.minute || '0', 10),
  };
};
