# arena-target-sample

A small public TypeScript sample app used as the target repo for **Spike Arena** — a tool that builds competing implementations behind one interface and benchmarks them.

## Structure

This repository contains **three seams**. Each seam has:

- An **interface file** (`src/<seam>/index.ts`) — the contract, never edited by contenders
- A **baseline implementation** (`src/<seam>/impl.ts`) — the **ONLY file contenders replace**
- **Contract tests** (`tests/<seam>/contract.test.ts`) — visible to contenders
- **Holdout tests** (`holdout/<seam>.holdout.test.ts`) — hidden from contenders

## Seams

### 1. Validation (`src/validation/`)
Validates order objects with strict rules:
- UUID v4 `id`
- Basic email format
- 1–100 items with SKU pattern `^[A-Z0-9-]{3,20}$`, qty 1–1000, unitPriceCents ≥ 0
- Currency: USD, EUR, or INR
- Optional note ≤ 500 chars
- Rejects unknown fields
- Returns all errors with dot/index paths (e.g., `items.0.qty`)

### 2. Cache (`src/cache/`)
LRU cache with `maxEntries` capacity:
- `get`, `set`, `has`, `delete`, `clear`, `size`
- Get/set refresh recency
- Evicts least recently used when exceeding `maxEntries`
- Throws `RangeError` if `maxEntries` not integer ≥ 1

### 3. Dates (`src/dates/`)
Date formatting/parsing with IANA time zones:
- `formatDate(date, pattern, timeZone)` — four patterns, English month names
- `parseIsoDate(s)` — accepts YYYY-MM-DD and full ISO 8601
- `toZonedParts(date, timeZone)` — returns `{year, month, day, hour, minute}` (month 1–12)
- Uses `Intl.DateTimeFormat` only

## Seam Rule

**Contenders replace only `src/<seam>/impl.ts`**. The interface (`index.ts`), tests, and benchmarks must not be modified.

## Commands

```bash
# Install dependencies
npm install

# Type-check
npm run typecheck

# Run contract tests (visible)
npm test

# Run holdout tests (hidden)
npm run test:holdout

# Run with coverage
npm run coverage

# Benchmark
node --import tsx bench/run.ts --seam <validation|cache|dates> --scenario <name> --runs <n> --warmup <n> --seed <n>
```

### Benchmark Scenarios

| Seam | Scenarios |
|------|-----------|
| validation | `valid_small`, `valid_large`, `invalid_many_errors` |
| cache | `read_heavy`, `write_heavy`, `mixed_eviction_pressure` |
| dates | `format_many`, `parse_many`, `timezone_conversion` |

### Benchmark Output

Prints exactly one JSON line to stdout:

```json
{
  "seam": "validation",
  "scenario": "valid_small",
  "runs": 10,
  "samplesMs": [0.12, 0.15, ...],
  "heapUsedMb": 12.34,
  "opsPerRun": 1
}
```

Unknown seam/scenario → stderr message, exit code 2.

## Requirements

- Windows + PowerShell
- Node 24
- TypeScript strict, ESM (`"type": "module"`)
- Cross-platform Node APIs only
- No runtime dependencies (devDependencies only)

## License

See [LICENSE](LICENSE).