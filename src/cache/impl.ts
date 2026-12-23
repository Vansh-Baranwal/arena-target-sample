import type { Cache, CreateCache } from './index.js';
import { LRUCache } from 'lru-cache';

export function createCache<K, V>(options: { maxEntries: number }): Cache<K, V> {
  const { maxEntries } = options;

  if (!Number.isInteger(maxEntries) || maxEntries < 1) {
    throw new RangeError('maxEntries must be an integer >= 1');
  }

  // lru-cache v11 requires key/value types to extend {}, but our interface allows any K, V.
  // Use type assertions to bridge this - at runtime, lru-cache accepts any key/value type.
  const lru = new LRUCache<K & {}, V & {}>({
    maxSize: maxEntries,
    sizeCalculation: () => 1,
  });

  return {
    get(key: K): V | undefined {
      return lru.get(key as K & {});
    },
    set(key: K, value: V): void {
      lru.set(key as K & {}, value as V & {});
    },
    has(key: K): boolean {
      return lru.has(key as K & {});
    },
    delete(key: K): boolean {
      return lru.delete(key as K & {});
    },
    clear(): void {
      lru.clear();
    },
    get size(): number {
      return lru.size;
    },
  };
}