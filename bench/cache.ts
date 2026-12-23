import type { Cache, CreateCache } from '../src/cache/index.js';

interface CacheBenchmarkResult {
  seam: 'cache';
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

function generateKeys(count: number, rng: () => number): string[] {
  return Array.from({ length: count }, () => `key-${Math.floor(rng() * 100000)}`);
}

export function runBenchmark(createCache: CreateCache, scenarioName: string, runs: number, warmup: number, seed: number): CacheBenchmarkResult {
  const rng = mulberry32(seed);
  const samplesMs: number[] = [];

  let cache: Cache<string, number>;
  let keys: string[];

  switch (scenarioName) {
    case 'read_heavy': {
      // Setup: populate cache with 1000 entries, then do 90% reads, 10% writes
      cache = createCache({ maxEntries: 1000 });
      keys = generateKeys(1000, rng);
      for (const key of keys) {
        cache.set(key, Math.floor(rng() * 10000));
      }

      // Warmup
      for (let i = 0; i < warmup; i++) {
        const key = keys[Math.floor(rng() * keys.length)]!;
        if (rng() < 0.9) {
          cache.get(key);
        } else {
          cache.set(key, Math.floor(rng() * 10000));
        }
      }

      // Measured runs
      for (let i = 0; i < runs; i++) {
        const start = performance.now();
        // Each run: 1000 operations
        for (let j = 0; j < 1000; j++) {
          const key = keys[Math.floor(rng() * keys.length)]!;
          if (rng() < 0.9) {
            cache.get(key);
          } else {
            cache.set(key, Math.floor(rng() * 10000));
          }
        }
        const end = performance.now();
        samplesMs.push(end - start);
      }
      break;
    }

    case 'write_heavy': {
      // Setup: empty cache, 90% writes, 10% reads
      cache = createCache({ maxEntries: 1000 });
      keys = generateKeys(2000, rng); // More keys than capacity

      // Warmup
      for (let i = 0; i < warmup; i++) {
        const key = keys[Math.floor(rng() * keys.length)]!;
        if (rng() < 0.9) {
          cache.set(key, Math.floor(rng() * 10000));
        } else {
          cache.get(key);
        }
      }

      // Measured runs
      for (let i = 0; i < runs; i++) {
        const start = performance.now();
        for (let j = 0; j < 1000; j++) {
          const key = keys[Math.floor(rng() * keys.length)]!;
          if (rng() < 0.9) {
            cache.set(key, Math.floor(rng() * 10000));
          } else {
            cache.get(key);
          }
        }
        const end = performance.now();
        samplesMs.push(end - start);
      }
      break;
    }

    case 'mixed_eviction_pressure': {
      // Setup: cache at capacity, mixed operations causing evictions
      cache = createCache({ maxEntries: 500 });
      keys = generateKeys(2000, rng);

      // Fill to capacity
      for (let i = 0; i < 500; i++) {
        cache.set(keys[i]!, i);
      }

      // Warmup
      for (let i = 0; i < warmup; i++) {
        const op = rng();
        if (op < 0.4) {
          cache.get(keys[Math.floor(rng() * 500)]!);
        } else if (op < 0.7) {
          cache.set(keys[500 + Math.floor(rng() * 500)]!, Math.floor(rng() * 10000));
        } else {
          cache.delete(keys[Math.floor(rng() * 500)]!);
        }
      }

      // Measured runs
      for (let i = 0; i < runs; i++) {
        const start = performance.now();
        for (let j = 0; j < 1000; j++) {
          const op = rng();
          if (op < 0.4) {
            cache.get(keys[Math.floor(rng() * keys.length)]!);
          } else if (op < 0.7) {
            cache.set(keys[Math.floor(rng() * keys.length)]!, Math.floor(rng() * 10000));
          } else {
            cache.delete(keys[Math.floor(rng() * keys.length)]!);
          }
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

  return {
    seam: 'cache',
    scenario: scenarioName,
    runs,
    samplesMs,
    heapUsedMb: Math.round(heapUsedMb * 100) / 100,
    opsPerRun: 1000,
  };
}