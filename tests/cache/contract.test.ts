import { describe, it, expect } from 'vitest';
import { createCache } from '../../src/cache/index.js';

describe('cache contract', () => {
  it('creates a cache with maxEntries', () => {
    const cache = createCache<string, number>({ maxEntries: 10 });
    expect(cache.size).toBe(0);
  });

  it('throws RangeError for maxEntries < 1', () => {
    expect(() => createCache({ maxEntries: 0 })).toThrow(RangeError);
    expect(() => createCache({ maxEntries: -1 })).toThrow(RangeError);
  });

  it('throws RangeError for non-integer maxEntries', () => {
    expect(() => createCache({ maxEntries: 1.5 })).toThrow(RangeError);
    expect(() => createCache({ maxEntries: NaN })).toThrow(RangeError);
  });

  it('sets and gets a value', () => {
    const cache = createCache<string, number>({ maxEntries: 10 });
    cache.set('a', 1);
    expect(cache.get('a')).toBe(1);
    expect(cache.size).toBe(1);
  });

  it('returns undefined for missing key', () => {
    const cache = createCache<string, number>({ maxEntries: 10 });
    expect(cache.get('missing')).toBeUndefined();
  });

  it('has returns true for existing key', () => {
    const cache = createCache<string, number>({ maxEntries: 10 });
    cache.set('a', 1);
    expect(cache.has('a')).toBe(true);
    expect(cache.has('b')).toBe(false);
  });

  it('delete removes a key', () => {
    const cache = createCache<string, number>({ maxEntries: 10 });
    cache.set('a', 1);
    expect(cache.delete('a')).toBe(true);
    expect(cache.has('a')).toBe(false);
    expect(cache.size).toBe(0);
  });

  it('delete returns false for missing key', () => {
    const cache = createCache<string, number>({ maxEntries: 10 });
    expect(cache.delete('missing')).toBe(false);
  });

  it('clear removes all entries', () => {
    const cache = createCache<string, number>({ maxEntries: 10 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.clear();
    expect(cache.size).toBe(0);
    expect(cache.has('a')).toBe(false);
    expect(cache.has('b')).toBe(false);
  });

  it('overwrites existing key', () => {
    const cache = createCache<string, number>({ maxEntries: 10 });
    cache.set('a', 1);
    cache.set('a', 2);
    expect(cache.get('a')).toBe(2);
    expect(cache.size).toBe(1);
  });

  it('evicts LRU when exceeding maxEntries', () => {
    const cache = createCache<string, number>({ maxEntries: 3 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    cache.set('d', 4); // Should evict 'a'
    expect(cache.has('a')).toBe(false);
    expect(cache.has('b')).toBe(true);
    expect(cache.has('c')).toBe(true);
    expect(cache.has('d')).toBe(true);
    expect(cache.size).toBe(3);
  });

  it('get refreshes recency (LRU)', () => {
    const cache = createCache<string, number>({ maxEntries: 3 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    cache.get('a'); // Access 'a' to make it most recent
    cache.set('d', 4); // Should evict 'b' (least recent)
    expect(cache.has('a')).toBe(true);
    expect(cache.has('b')).toBe(false);
    expect(cache.has('c')).toBe(true);
    expect(cache.has('d')).toBe(true);
  });

  it('set refreshes recency (LRU)', () => {
    const cache = createCache<string, number>({ maxEntries: 3 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    cache.set('a', 10); // Update 'a' to make it most recent
    cache.set('d', 4); // Should evict 'b'
    expect(cache.has('a')).toBe(true);
    expect(cache.has('b')).toBe(false);
    expect(cache.has('c')).toBe(true);
    expect(cache.has('d')).toBe(true);
    expect(cache.get('a')).toBe(10);
  });

  it('works with different key types', () => {
    const cache = createCache<number, string>({ maxEntries: 10 });
    cache.set(1, 'one');
    cache.set(2, 'two');
    expect(cache.get(1)).toBe('one');
    expect(cache.get(2)).toBe('two');
  });

  it('works with object keys', () => {
    const cache = createCache<object, string>({ maxEntries: 10 });
    const key1 = { id: 1 };
    const key2 = { id: 2 };
    cache.set(key1, 'one');
    cache.set(key2, 'two');
    expect(cache.get(key1)).toBe('one');
    expect(cache.get(key2)).toBe('two');
    expect(cache.get({ id: 1 })).toBeUndefined(); // Different object reference
  });

  it('works with complex values', () => {
    const cache = createCache<string, { nested: { value: number } }>({ maxEntries: 10 });
    cache.set('a', { nested: { value: 42 } });
    expect(cache.get('a')?.nested.value).toBe(42);
  });

  it('eviction order with multiple accesses', () => {
    const cache = createCache<string, number>({ maxEntries: 4 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    cache.set('d', 4);
    // Access order: a, b, c, d (d most recent)
    cache.get('a'); // a becomes most recent
    cache.get('b'); // b becomes most recent
    // Order now: c, d, a, b (c least recent)
    cache.set('e', 5); // Should evict c
    expect(cache.has('c')).toBe(false);
    expect(cache.has('d')).toBe(true);
    expect(cache.has('a')).toBe(true);
    expect(cache.has('b')).toBe(true);
    expect(cache.has('e')).toBe(true);
  });

  it('size is accurate after eviction', () => {
    const cache = createCache<string, number>({ maxEntries: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.size).toBe(2);
    cache.set('c', 3); // evicts a
    expect(cache.size).toBe(2);
  });

  it('size is accurate after delete', () => {
    const cache = createCache<string, number>({ maxEntries: 10 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.delete('a');
    expect(cache.size).toBe(1);
  });

  it('clear resets size to 0', () => {
    const cache = createCache<string, number>({ maxEntries: 10 });
    cache.set('a', 1);
    cache.clear();
    expect(cache.size).toBe(0);
  });
});