import { validateOrder } from '../src/validation/index.js';
import { createCache } from '../src/cache/index.js';
import { runBenchmark as runValidationBench } from './validation.js';
import { runBenchmark as runCacheBench } from './cache.js';
import { runBenchmark as runDatesBench } from './dates.js';

interface BenchResult {
  seam: string;
  scenario: string;
  runs: number;
  samplesMs: number[];
  heapUsedMb: number;
  opsPerRun: number;
}

function parseArgs(): { seam: string; scenario: string; runs: number; warmup: number; seed: number } | null {
  const args = process.argv.slice(2);
  const opts: Record<string, string> = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg) continue;
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const value = args[i + 1];
      if (value && !value.startsWith('--')) {
        opts[key] = value;
        i++;
      } else {
        opts[key] = 'true';
      }
    }
  }

  const seam = opts.seam ?? '';
  const scenario = opts.scenario ?? '';
  const runs = parseInt(opts.runs ?? '10', 10);
  const warmup = parseInt(opts.warmup ?? '5', 10);
  const seed = parseInt(opts.seed ?? '42', 10);

  if (!seam || !scenario) {
    return null;
  }

  return { seam, scenario, runs, warmup, seed };
}

async function main() {
  const parsed = parseArgs();

  if (!parsed) {
    console.error('Usage: node --import tsx bench/run.ts --seam <validation|cache|dates> --scenario <name> --runs <n> --warmup <n> --seed <n>');
    console.error('');
    console.error('Scenarios:');
    console.error('  validation: valid_small, valid_large, invalid_many_errors');
    console.error('  cache: read_heavy, write_heavy, mixed_eviction_pressure');
    console.error('  dates: format_many, parse_many, timezone_conversion');
    process.exit(2);
  }

  const { seam, scenario, runs, warmup, seed } = parsed;

  let result: BenchResult;

  try {
    switch (seam) {
      case 'validation': {
        result = runValidationBench(validateOrder, scenario, runs, warmup, seed);
        break;
      }
      case 'cache': {
        result = runCacheBench(createCache, scenario, runs, warmup, seed);
        break;
      }
      case 'dates': {
        result = runDatesBench(scenario, runs, warmup, seed);
        break;
      }
      default: {
        console.error(`Unknown seam: ${seam}`);
        process.exit(2);
      }
    }
  } catch (error) {
    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(String(error));
    }
    process.exit(2);
  }

  // Output exactly one JSON line
  console.log(JSON.stringify(result));
}

main();