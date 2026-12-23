import type { Cache, CreateCache } from './index.js';

export function createCache<K, V>(options: { maxEntries: number }): Cache<K, V> {
  const { maxEntries } = options;

  if (!Number.isInteger(maxEntries) || maxEntries < 1) {
    throw new RangeError('maxEntries must be an integer >= 1');
  }

  const map = new Map<K, V>();

  // Track access order for LRU: most recently used at the end
  const accessOrder = new Map<K, number>();
  let accessCounter = 0;

  function updateAccess(key: K): void {
    accessCounter++;
    accessOrder.set(key, accessCounter);
  }

  function evictIfNeeded(): void {
    if (map.size > maxEntries) {
      // Find least recently used key
      let lruKey: K | null = null;
      let lruTime = Infinity;
      for (const [key, time] of accessOrder) {
        if (time < lruTime) {
          lruTime = time;
          lruKey = key;
        }
      }
      if (lruKey !== null) {
        map.delete(lruKey);
        accessOrder.delete(lruKey);
      }
    }
  }

  return {
    get(key: K): V | undefined {
      const value = map.get(key);
      if (value !== undefined) {
        updateAccess(key);
      }
      return value;
    },
    set(key: K, value: V): void {
      map.set(key, value);
      updateAccess(key);
      evictIfNeeded();
    },
    has(key: K): boolean {
      return map.has(key);
    },
    delete(key: K): boolean {
      accessOrder.delete(key);
      return map.delete(key);
    },
    clear(): void {
      map.clear();
      accessOrder.clear();
      accessCounter = 0;
    },
    get size(): number {
      return map.size;
    },
  };
}
// smoke 1798019996061
