import { format, parseISO } from 'date-fns';
import { TZDate } from '@date-fns/tz';
import { DatePattern } from './index.js';

export const formatDate = (date: Date, pattern: DatePattern, timeZone: string): string => {
  const zonedDate = new TZDate(date, timeZone);
  return format(zonedDate, pattern);
};

export const parseIsoDate = (s: string): Date | null => {
  if (typeof s !== 'string' || s === '') return null;
  const isoRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?(Z|[+-]\d{2}:\d{2})?)?$/;
  if (!isoRegex.test(s)) return null;

  const parsed = parseISO(s);
  if (isNaN(parsed.getTime())) return null;
  
  if (s.length === 10) {
    const parts = s.split('-');
    const y = parseInt(parts[0] ?? '', 10);
    const m = parseInt(parts[1] ?? '', 10);
    const d = parseInt(parts[2] ?? '', 10);
    if (isNaN(y) || isNaN(m) || isNaN(d) || m < 1 || m > 12 || d < 1 || d > 31) return null;
    const dObj = new Date(Date.UTC(y, m - 1, d));
    if (dObj.getUTCFullYear() !== y || dObj.getUTCMonth() !== m - 1 || dObj.getUTCDate() !== d) return null;
    return dObj;
  }

  return parsed;
};

export const toZonedParts = (date: Date, timeZone: string) => {
  const zonedDate = new TZDate(date, timeZone);
  return {
    year: zonedDate.getFullYear(),
    month: zonedDate.getMonth() + 1,
    day: zonedDate.getDate(),
    hour: zonedDate.getHours(),
    minute: zonedDate.getMinutes(),
  };
};
