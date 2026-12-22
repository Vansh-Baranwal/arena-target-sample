import { describe, it, expect } from 'vitest';
import { formatDate, parseIsoDate, toZonedParts } from '../../src/dates/index.js';

describe('dates contract', () => {
  describe('formatDate', () => {
    it('formats yyyy-MM-dd in UTC', () => {
      const date = new Date('2024-01-15T12:30:00Z');
      expect(formatDate(date, 'yyyy-MM-dd', 'UTC')).toBe('2024-01-15');
    });

    it('formats yyyy-MM-dd in America/New_York', () => {
      const date = new Date('2024-01-15T12:30:00Z');
      expect(formatDate(date, 'yyyy-MM-dd', 'America/New_York')).toBe('2024-01-15');
    });

    it('formats dd/MM/yyyy', () => {
      const date = new Date('2024-01-15T12:30:00Z');
      expect(formatDate(date, 'dd/MM/yyyy', 'UTC')).toBe('15/01/2024');
    });

    it('formats MMM d, yyyy with English month names', () => {
      const date = new Date('2024-01-15T12:30:00Z');
      expect(formatDate(date, 'MMM d, yyyy', 'UTC')).toBe('Jan 15, 2024');
    });

    it('formats yyyy-MM-dd HH:mm', () => {
      const date = new Date('2024-01-15T12:30:00Z');
      expect(formatDate(date, 'yyyy-MM-dd HH:mm', 'UTC')).toBe('2024-01-15 12:30');
    });

    it('handles DST transition in Europe/London (spring forward)', () => {
      // 2024-03-31 01:00 UTC = 2024-03-31 01:00 GMT (before DST)
      // 2024-03-31 02:00 UTC = 2024-03-31 03:00 BST (after DST)
      const beforeDst = new Date('2024-03-31T00:30:00Z');
      const afterDst = new Date('2024-03-31T02:30:00Z');
      expect(formatDate(beforeDst, 'yyyy-MM-dd HH:mm', 'Europe/London')).toBe('2024-03-31 00:30');
      expect(formatDate(afterDst, 'yyyy-MM-dd HH:mm', 'Europe/London')).toBe('2024-03-31 03:30');
    });

    it('handles DST transition in Europe/London (fall back)', () => {
      // 2024-10-27 01:00 UTC = 2024-10-27 02:00 BST (before fall back)
      // 2024-10-27 02:00 UTC = 2024-10-27 02:00 GMT (after fall back)
      const beforeFallBack = new Date('2024-10-27T00:30:00Z');
      const afterFallBack = new Date('2024-10-27T02:30:00Z');
      expect(formatDate(beforeFallBack, 'yyyy-MM-dd HH:mm', 'Europe/London')).toBe('2024-10-27 01:30');
      expect(formatDate(afterFallBack, 'yyyy-MM-dd HH:mm', 'Europe/London')).toBe('2024-10-27 02:30');
    });

    it('handles Asia/Kolkata offset (+05:30)', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      expect(formatDate(date, 'yyyy-MM-dd HH:mm', 'Asia/Kolkata')).toBe('2024-01-15 17:30');
    });

    it('handles leap day', () => {
      const date = new Date('2024-02-29T12:30:00Z');
      expect(formatDate(date, 'yyyy-MM-dd', 'UTC')).toBe('2024-02-29');
      expect(formatDate(date, 'dd/MM/yyyy', 'UTC')).toBe('29/02/2024');
      expect(formatDate(date, 'MMM d, yyyy', 'UTC')).toBe('Feb 29, 2024');
    });

    it('handles year boundary', () => {
      const date = new Date('2023-12-31T23:30:00Z');
      expect(formatDate(date, 'yyyy-MM-dd', 'America/New_York')).toBe('2023-12-31');
      // 2024-01-01T00:30:00Z is still 2023-12-31 in America/New_York (EST, UTC-5)
      const date2 = new Date('2024-01-01T00:30:00Z');
      expect(formatDate(date2, 'yyyy-MM-dd', 'America/New_York')).toBe('2023-12-31');
      // Use UTC for clean year boundary
      const date3 = new Date('2024-01-01T00:00:00Z');
      expect(formatDate(date3, 'yyyy-MM-dd', 'UTC')).toBe('2024-01-01');
    });

    it('handles all months in MMM format', () => {
      const months = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
      ];
      for (let i = 0; i < 12; i++) {
        const date = new Date(2024, i, 15, 12, 0, 0);
        expect(formatDate(date, 'MMM d, yyyy', 'UTC')).toBe(`${months[i]} 15, 2024`);
      }
    });
  });

  describe('parseIsoDate', () => {
    it('parses YYYY-MM-DD', () => {
      const date = parseIsoDate('2024-01-15');
      expect(date).toBeInstanceOf(Date);
      expect(date?.getUTCFullYear()).toBe(2024);
      expect(date?.getUTCMonth()).toBe(0);
      expect(date?.getUTCDate()).toBe(15);
    });

    it('parses full ISO 8601 with Z', () => {
      const date = parseIsoDate('2024-01-15T12:30:00Z');
      expect(date).toBeInstanceOf(Date);
      expect(date?.getTime()).toBe(new Date('2024-01-15T12:30:00Z').getTime());
    });

    it('parses full ISO 8601 with positive offset', () => {
      const date = parseIsoDate('2024-01-15T12:30:00+05:30');
      expect(date).toBeInstanceOf(Date);
      expect(date?.getTime()).toBe(new Date('2024-01-15T12:30:00+05:30').getTime());
    });

    it('parses full ISO 8601 with negative offset', () => {
      const date = parseIsoDate('2024-01-15T12:30:00-05:00');
      expect(date).toBeInstanceOf(Date);
      expect(date?.getTime()).toBe(new Date('2024-01-15T12:30:00-05:00').getTime());
    });

    it('parses ISO with milliseconds', () => {
      const date = parseIsoDate('2024-01-15T12:30:00.123Z');
      expect(date).toBeInstanceOf(Date);
      expect(date?.getTime()).toBe(new Date('2024-01-15T12:30:00.123Z').getTime());
    });

    it('returns null for invalid date string', () => {
      expect(parseIsoDate('not-a-date')).toBeNull();
      expect(parseIsoDate('2024-13-01')).toBeNull();
      expect(parseIsoDate('2024-01-32')).toBeNull();
      expect(parseIsoDate('')).toBeNull();
    });

    it('returns null for non-string input', () => {
      // @ts-expect-error testing non-string input
      expect(parseIsoDate(123)).toBeNull();
      // @ts-expect-error testing non-string input
      expect(parseIsoDate(null)).toBeNull();
      // @ts-expect-error testing non-string input
      expect(parseIsoDate(undefined)).toBeNull();
    });

    it('returns null for invalid ISO format', () => {
      expect(parseIsoDate('2024/01/15')).toBeNull();
      expect(parseIsoDate('15-01-2024')).toBeNull();
    });

    it('handles leap day in YYYY-MM-DD', () => {
      const date = parseIsoDate('2024-02-29');
      expect(date).toBeInstanceOf(Date);
      expect(date?.getUTCFullYear()).toBe(2024);
      expect(date?.getUTCMonth()).toBe(1);
      expect(date?.getUTCDate()).toBe(29);
    });

    it('rejects invalid leap day', () => {
      expect(parseIsoDate('2023-02-29')).toBeNull();
    });
  });

  describe('toZonedParts', () => {
    it('returns correct parts in UTC', () => {
      const date = new Date('2024-01-15T12:30:00Z');
      const parts = toZonedParts(date, 'UTC');
      expect(parts).toEqual({ year: 2024, month: 1, day: 15, hour: 12, minute: 30 });
    });

    it('returns correct parts in America/New_York (EST)', () => {
      const date = new Date('2024-01-15T12:30:00Z');
      const parts = toZonedParts(date, 'America/New_York');
      expect(parts).toEqual({ year: 2024, month: 1, day: 15, hour: 7, minute: 30 });
    });

    it('returns correct parts in Asia/Kolkata', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      const parts = toZonedParts(date, 'Asia/Kolkata');
      expect(parts).toEqual({ year: 2024, month: 1, day: 15, hour: 17, minute: 30 });
    });

    it('handles DST in Europe/London (summer)', () => {
      const date = new Date('2024-07-15T12:00:00Z');
      const parts = toZonedParts(date, 'Europe/London');
      expect(parts.hour).toBe(13); // BST is UTC+1
    });

    it('handles DST in Europe/London (winter)', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      const parts = toZonedParts(date, 'Europe/London');
      expect(parts.hour).toBe(12); // GMT is UTC+0
    });

    it('handles leap day', () => {
      const date = new Date('2024-02-29T12:30:00Z');
      const parts = toZonedParts(date, 'UTC');
      expect(parts).toEqual({ year: 2024, month: 2, day: 29, hour: 12, minute: 30 });
    });

    it('handles year boundary', () => {
      const date = new Date('2023-12-31T23:30:00Z');
      const parts = toZonedParts(date, 'UTC');
      expect(parts).toEqual({ year: 2023, month: 12, day: 31, hour: 23, minute: 30 });
    });

    it('month is 1-12', () => {
      for (let m = 0; m < 12; m++) {
        const date = new Date(2024, m, 15, 12, 0, 0);
        const parts = toZonedParts(date, 'UTC');
        expect(parts.month).toBe(m + 1);
      }
    });
  });
});