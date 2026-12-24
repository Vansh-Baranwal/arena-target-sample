import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';
import customParseFormat from 'dayjs/plugin/customParseFormat.js';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);

export type DatePattern = 'yyyy-MM-dd' | 'dd/MM/yyyy' | 'MMM d, yyyy' | 'yyyy-MM-dd HH:mm';

const dayjsPatterns: Record<DatePattern, string> = {
  'yyyy-MM-dd': 'YYYY-MM-DD',
  'dd/MM/yyyy': 'DD/MM/YYYY',
  'MMM d, yyyy': 'MMM D, YYYY',
  'yyyy-MM-dd HH:mm': 'YYYY-MM-DD HH:mm',
};

export const formatDate = (date: Date, pattern: DatePattern, timeZone: string): string => {
  return dayjs(date).tz(timeZone).format(dayjsPatterns[pattern]);
};

export const parseIsoDate = (s: string): Date | null => {
  if (typeof s !== 'string' || !s) return null;
  // Use regex to ensure format is strictly YYYY-MM-DD or valid ISO 8601
  const isoDateRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?(Z|[+-]\d{2}:?\d{2})?)?$/;
  if (!isoDateRegex.test(s)) return null;

  // For YYYY-MM-DD, we MUST use UTC to avoid local timezone shifts.
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const d = dayjs.utc(s, 'YYYY-MM-DD', true);
    return d.isValid() ? d.toDate() : null;
  }
  
  const d = dayjs(s);
  return d.isValid() ? d.toDate() : null;
};

export const toZonedParts = (date: Date, timeZone: string) => {
  const d = dayjs(date).tz(timeZone);
  return {
    year: d.year(),
    month: d.month() + 1,
    day: d.date(),
    hour: d.hour(),
    minute: d.minute(),
  };
};
