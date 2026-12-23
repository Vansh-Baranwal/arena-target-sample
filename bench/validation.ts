import type { ValidateOrder } from '../src/validation/index.js';

export function generateValidSmall(rng: () => number) {
  return {
    id: '550e8400-e29b-41d4-a716-446655440000',
    customerEmail: 'test@example.com',
    items: [
      { sku: 'ABC-123', qty: 1, unitPriceCents: 1000 },
    ],
    currency: 'USD',
  };
}

export function generateValidLarge(rng: () => number) {
  const itemCount = 100;
  const items = [];
  for (let i = 0; i < itemCount; i++) {
    items.push({
      sku: `SKU-${i.toString().padStart(3, '0')}`,
      qty: Math.floor(rng() * 1000) + 1,
      unitPriceCents: Math.floor(rng() * 10000),
    });
  }
  return {
    id: '550e8400-e29b-41d4-a716-446655440000',
    customerEmail: 'test@example.com',
    items,
    currency: 'USD',
  };
}

export function generateInvalidManyErrors(rng: () => number) {
  const itemCount = 10;
  const items = [];
  for (let i = 0; i < itemCount; i++) {
    items.push({
      sku: `invalid-sku-${i}`,
      qty: -Math.floor(rng() * 1000) - 1,
      unitPriceCents: -Math.floor(rng() * 1000) - 1,
    });
  }
  return {
    id: 'not-a-uuid',
    customerEmail: 'not-an-email',
    items,
    currency: 'INVALID',
    note: 'x'.repeat(600),
  };
}

export const scenarios = {
  valid_small: generateValidSmall,
  valid_large: generateValidLarge,
  invalid_many_errors: generateInvalidManyErrors,
};

export function runBenchmark(validateOrder: ValidateOrder, scenarioName: string, runs: number, warmup: number, seed: number) {
  const generate = scenarios[scenarioName as keyof typeof scenarios];
  if (!generate) {
    throw new Error(`Unknown scenario: ${scenarioName}`);
  }

  // Mulberry32 PRNG
  let state = seed >>> 0;
  function rng() {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  const samplesMs: number[] = [];

  // Warmup runs
  for (let i = 0; i < warmup; i++) {
    const input = generate(rng);
    validateOrder(input);
  }

  // Measured runs
  for (let i = 0; i < runs; i++) {
    const input = generate(rng);
    const start = performance.now();
    validateOrder(input);
    const end = performance.now();
    samplesMs.push(end - start);
  }

  // Force GC if available
  if (global.gc) {
    global.gc();
  }

  const heapUsedMb = process.memoryUsage().heapUsed / 1024 / 1024;

  return {
    seam: 'validation',
    scenario: scenarioName,
    runs,
    samplesMs,
    heapUsedMb: Math.round(heapUsedMb * 100) / 100,
    opsPerRun: 1,
  };
}