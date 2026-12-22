import { formatDate, parseIsoDate, toZonedParts } from '../src/dates/index.js';

type DatePattern = 'yyyy-MM-dd' | 'dd/MM/yyyy' | 'MMM d, yyyy' | 'yyyy-MM-dd HH:mm';

interface DatesBenchmarkResult {
  seam: 'dates';
  scenario: string;
  runs: number;
  samplesMs: number[];
  heapUsedMb: number;
  opsPerRun: number;
}

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomDate(rng: () => number, yearStart = 2020, yearEnd = 2025): Date {
  const year = yearStart + Math.floor(rng() * (yearEnd - yearStart + 1));
  const month = Math.floor(rng() * 12);
  const day = 1 + Math.floor(rng() * 28);
  const hour = Math.floor(rng() * 24);
  const minute = Math.floor(rng() * 60);
  const second = Math.floor(rng() * 60);
  return new Date(Date.UTC(year, month, day, hour, minute, second));
}

function randomTimeZone(rng: () => number): string {
  const zones = [
    'UTC',
    'America/New_York',
    'America/Los_Angeles',
    'Europe/London',
    'Europe/Paris',
    'Asia/Tokyo',
    'Asia/Kolkata',
    'Australia/Sydney',
  ];
  return zones[Math.floor(rng() * zones.length)]!;
}

function randomPattern(rng: () => number): DatePattern {
  const patterns: DatePattern[] = ['yyyy-MM-dd', 'dd/MM/yyyy', 'MMM d, yyyy', 'yyyy-MM-dd HH:mm'];
  return patterns[Math.floor(rng() * patterns.length)]!;
}

function randomIsoString(rng: () => number): string {
  const date = randomDate(rng);
  const formats: (() => string)[] = [
    () => date.toISOString(),
    () => date.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    () => date.toISOString().split('T')[0]!, // YYYY-MM-DD
    () => {
      const offset = Math.floor(rng() * 24) - 12;
      const sign = offset >= 0 ? '+' : '-';
      const absOffset = Math.abs(offset);
      return date.toISOString().replace('Z', `${sign}${absOffset.toString().padStart(2, '0')}:00`);
    },
  ];
  const formatFn = formats[Math.floor(rng() * formats.length)];
  return formatFn!();
}

function randomInvalidIsoString(rng: () => number): string {
  const invalids = [
    'not-a-date',
    '2024-13-01',
    '2024-01-32',
    '2024/01/15',
    '15-01-2024',
    '',
    '2024-02-30',
    '2023-02-29',
  ];
  return invalids[Math.floor(rng() * invalids.length)]!;
}

export function runBenchmark(scenarioName: string, runs: number, warmup: number, seed: number): DatesBenchmarkResult {
  const rng = mulberry32(seed);
  const samplesMs: number[] = [];

  let dates: Date[];
  let timeZones: string[];
  let patterns: DatePattern[];
  let isoStrings: string[];

  switch (scenarioName) {
    case 'format_many': {
      // Pre-generate 1000 dates, timezones, patterns
      dates = Array.from({ length: 1000 }, () => randomDate(rng));
      timeZones = Array.from({ length: 1000 }, () => randomTimeZone(rng));
      patterns = Array.from({ length: 1000 }, () => randomPattern(rng));

      // Warmup
      for (let i = 0; i < warmup; i++) {
        for (let j = 0; j < 1000; j++) {
          formatDate(dates[j]!, patterns[j]!, timeZones[j]!);
        }
      }

      // Measured runs
      for (let i = 0; i < runs; i++) {
        const start = performance.now();
        for (let j = 0; j < 1000; j++) {
          formatDate(dates[j]!, patterns[j]!, timeZones[j]!);
        }
        const end = performance.now();
        samplesMs.push(end - start);
      }
      break;
    }

    case 'parse_many': {
      // Mix of valid and invalid ISO strings
      isoStrings = Array.from({ length: 1000 }, () => (rng() < 0.8 ? randomIsoString(rng) : randomInvalidIsoString(rng)));

      // Warmup
      for (let i = 0; i < warmup; i++) {
        for (let j = 0; j < 1000; j++) {
          parseIsoDate(isoStrings[j]!);
        }
      }

      // Measured runs
      for (let i = 0; i < runs; i++) {
        const start = performance.now();
        for (let j = 0; j < 1000; j++) {
          parseIsoDate(isoStrings[j]!);
        }
        const end = performance.now();
        samplesMs.push(end - start);
      }
      break;
    }

    case 'timezone_conversion': {
      // Many dates converted to many timezones
      dates = Array.from({ length: 500 }, () => randomDate(rng));
      timeZones = Array.from({ length: 500 }, () => randomTimeZone(rng));

      // Warmup
      for (let i = 0; i < warmup; i++) {
        for (let j = 0; j < 500; j++) {
          toZonedParts(dates[j]!, timeZones[j]!);
        }
      }

      // Measured runs
      for (let i = 0; i < runs; i++) {
        const start = performance.now();
        for (let j = 0; j < 500; j++) {
          toZonedParts(dates[j]!, timeZones[j]!);
        }
        const end = performance.now();
        samplesMs.push(end - start);
      }
      break;
    }

    default:
      throw new Error(`Unknown scenario: ${scenarioName}`);
  }

  if (global.gc) {
    global.gc();
  }

  const heapUsedMb = process.memoryUsage().heapUsed / 1024 / 1024;

  const opsPerRun = scenarioName === 'timezone_conversion' ? 500 : 1000;

  return {
    seam: 'dates',
    scenario: scenarioName,
    runs,
    samplesMs,
    heapUsedMb: Math.round(heapUsedMb * 100) / 100,
    opsPerRun,
  };
}