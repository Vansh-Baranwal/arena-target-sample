import { describe, it, expect } from 'vitest';
import { formatDate, parseIsoDate, toZonedParts } from '../src/dates/index.js';

describe('dates holdout', () => {
  describe('formatDate', () => {
    it('formats correctly at DST spring forward gap', () => {
      // 2024-03-10 in America/New_York: clocks jump from 2:00 to 3:00
      // 2024-03-10T06:30:00Z = 2024-03-10 01:30 EST (before gap)
      // 2024-03-10T07:30:00Z = 2024-03-10 03:30 EDT (after gap)
      const beforeGap = new Date('2024-03-10T06:30:00Z');
      const afterGap = new Date('2024-03-10T07:30:00Z');
      expect(formatDate(beforeGap, 'yyyy-MM-dd HH:mm', 'America/New_York')).toBe('2024-03-10 01:30');
      expect(formatDate(afterGap, 'yyyy-MM-dd HH:mm', 'America/New_York')).toBe('2024-03-10 03:30');
    });

    it('formats correctly at DST fall back overlap', () => {
      // 2024-11-03 in America/New_York: clocks go back from 2:00 to 1:00
      // First 1:30 (EDT) = 2024-11-03T05:30:00Z
      // Second 1:30 (EST) = 2024-11-03T06:30:00Z
      const first = new Date('2024-11-03T05:30:00Z');
      const second = new Date('2024-11-03T06:30:00Z');
      // Both format as 01:30 but represent different instants
      expect(formatDate(first, 'yyyy-MM-dd HH:mm', 'America/New_York')).toBe('2024-11-03 01:30');
      expect(formatDate(second, 'yyyy-MM-dd HH:mm', 'America/New_York')).toBe('2024-11-03 01:30');
    });

    it('handles Australia/Sydney DST (opposite hemisphere)', () => {
      // Australia/Sydney: DST starts first Sunday in October, ends first Sunday in April
      // 2024-01-15 is in DST (AEDT, UTC+11)
      const summer = new Date('2024-01-15T12:00:00Z');
      expect(formatDate(summer, 'yyyy-MM-dd HH:mm', 'Australia/Sydney')).toBe('2024-01-15 23:00');
      // 2024-07-15 is in standard time (AEST, UTC+10)
      const winter = new Date('2024-07-15T12:00:00Z');
      expect(formatDate(winter, 'yyyy-MM-dd HH:mm', 'Australia/Sydney')).toBe('2024-07-15 22:00');
    });

    it('handles Pacific/Kiritimati (UTC+14)', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      expect(formatDate(date, 'yyyy-MM-dd HH:mm', 'Pacific/Kiritimati')).toBe('2024-01-16 02:00');
    });

    it('handles Pacific/Honolulu (UTC-10)', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      expect(formatDate(date, 'yyyy-MM-dd HH:mm', 'Pacific/Honolulu')).toBe('2024-01-15 02:00');
    });

    it('formats single digit day correctly in MMM d, yyyy', () => {
      const date = new Date('2024-01-05T12:00:00Z');
      expect(formatDate(date, 'MMM d, yyyy', 'UTC')).toBe('Jan 5, 2024');
    });

    it('formats single digit hour/minute correctly in yyyy-MM-dd HH:mm', () => {
      const date = new Date('2024-01-15T03:05:00Z');
      expect(formatDate(date, 'yyyy-MM-dd HH:mm', 'UTC')).toBe('2024-01-15 03:05');
    });
  });

  describe('parseIsoDate', () => {
    it('parses ISO with timezone offset and minutes', () => {
      const date = parseIsoDate('2024-01-15T12:30:00+05:30');
      expect(date).toBeInstanceOf(Date);
      expect(date?.getTime()).toBe(new Date('2024-01-15T12:30:00+05:30').getTime());
    });

    it('parses ISO with seconds but no milliseconds', () => {
      const date = parseIsoDate('2024-01-15T12:30:00Z');
      expect(date).toBeInstanceOf(Date);
      expect(date?.getUTCSeconds()).toBe(0);
    });

    it('parses ISO with milliseconds', () => {
      const date = parseIsoDate('2024-01-15T12:30:00.123Z');
      expect(date).toBeInstanceOf(Date);
      expect(date?.getUTCMilliseconds()).toBe(123);
    });

    it('returns null for date with invalid day for month', () => {
      expect(parseIsoDate('2024-04-31')).toBeNull();
      expect(parseIsoDate('2024-02-30')).toBeNull();
    });

    it('returns null for February 29 on non-leap year', () => {
      expect(parseIsoDate('2023-02-29')).toBeNull();
      expect(parseIsoDate('2022-02-29')).toBeNull();
      expect(parseIsoDate('2021-02-29')).toBeNull();
    });

    it('accepts February 29 on leap years', () => {
      expect(parseIsoDate('2024-02-29')).not.toBeNull();
      expect(parseIsoDate('2020-02-29')).not.toBeNull();
      expect(parseIsoDate('2000-02-29')).not.toBeNull();
    });

    it('rejects year 0000', () => {
      expect(parseIsoDate('0000-01-01')).toBeNull();
    });

    it('parses negative years if supported', () => {
      // JS Date doesn't support negative years well
      expect(parseIsoDate('-0001-01-01')).toBeNull();
    });

    it('returns null for ISO string with time but invalid', () => {
      expect(parseIsoDate('2024-01-15T25:00:00Z')).toBeNull();
      expect(parseIsoDate('2024-01-15T12:60:00Z')).toBeNull();
    });
  });

  describe('toZonedParts', () => {
    it('returns correct parts at DST spring forward', () => {
      const date = new Date('2024-03-10T07:30:00Z'); // 3:30 AM EDT
      const parts = toZonedParts(date, 'America/New_York');
      expect(parts.hour).toBe(3);
      expect(parts.minute).toBe(30);
    });

    it('returns correct parts at DST fall back', () => {
      const date = new Date('2024-11-03T06:30:00Z'); // 1:30 AM EST (second occurrence)
      const parts = toZonedParts(date, 'America/New_York');
      expect(parts.hour).toBe(1);
      expect(parts.minute).toBe(30);
    });

    it('returns correct parts for UTC+14', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      const parts = toZonedParts(date, 'Pacific/Kiritimati');
      expect(parts.day).toBe(16);
      expect(parts.hour).toBe(2);
    });

    it('returns correct parts for UTC-10', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      const parts = toZonedParts(date, 'Pacific/Honolulu');
      expect(parts.day).toBe(15);
      expect(parts.hour).toBe(2);
    });

    it('month is always 1-12', () => {
      const date = new Date('2024-12-31T23:00:00Z');
      const parts = toZonedParts(date, 'Pacific/Kiritimati'); // Next day
      expect(parts.month).toBe(1);
      expect(parts.day).toBe(1);
      expect(parts.year).toBe(2025);
    });

    it('handles midnight correctly', () => {
      const date = new Date('2024-01-15T00:00:00Z');
      const parts = toZonedParts(date, 'UTC');
      expect(parts.hour).toBe(0);
      expect(parts.minute).toBe(0);
    });
  });
});