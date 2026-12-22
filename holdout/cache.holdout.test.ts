import { describe, it, expect } from 'vitest';
import { createCache } from '../src/cache/index.js';

describe('cache holdout', () => {
  it('evicts correctly when updating existing key at capacity', () => {
    const cache = createCache<string, number>({ maxEntries: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('a', 10); // Update 'a', should not evict
    expect(cache.size).toBe(2);
    expect(cache.get('a')).toBe(10);
    expect(cache.get('b')).toBe(2);
  });

  it('evicts LRU after multiple get/set interleaved', () => {
    const cache = createCache<string, number>({ maxEntries: 3 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    cache.get('a');
    cache.set('d', 4); // evicts b
    cache.get('c');
    cache.set('e', 5); // evicts d? No, d is most recent. Order: b, a, c, d -> b evicted first. Now a, c, d. get(c) -> a, d, c. set(e) -> evicts a
    expect(cache.has('a')).toBe(false);
    expect(cache.has('b')).toBe(false);
    expect(cache.has('c')).toBe(true);
    expect(cache.has('d')).toBe(true);
    expect(cache.has('e')).toBe(true);
  });

  it('delete does not affect recency of other keys', () => {
    const cache = createCache<string, number>({ maxEntries: 3 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    cache.delete('b');
    cache.set('d', 4); // Size goes 3->2->3, no eviction (at capacity)
    expect(cache.has('a')).toBe(true);
    expect(cache.has('c')).toBe(true);
    expect(cache.has('d')).toBe(true);
    expect(cache.size).toBe(3);
  });

  it('clear resets recency tracking', () => {
    const cache = createCache<string, number>({ maxEntries: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.clear();
    cache.set('c', 3);
    cache.set('d', 4);
    cache.set('e', 5); // Should evict c
    expect(cache.has('c')).toBe(false);
    expect(cache.has('d')).toBe(true);
    expect(cache.has('e')).toBe(true);
  });

  it('handles NaN as key', () => {
    const cache = createCache<number, string>({ maxEntries: 10 });
    cache.set(NaN, 'not a number');
    // Map treats NaN as equal for keys (unlike ===)
    expect(cache.get(NaN)).toBe('not a number');
  });

  it('handles +0 and -0 as same key', () => {
    const cache = createCache<number, string>({ maxEntries: 10 });
    cache.set(0, 'zero');
    expect(cache.get(-0)).toBe('zero');
    cache.set(-0, 'minus zero');
    expect(cache.get(0)).toBe('minus zero');
    expect(cache.size).toBe(1);
  });

  it('handles Symbol as key', () => {
    const cache = createCache<symbol, string>({ maxEntries: 10 });
    const sym = Symbol('test');
    cache.set(sym, 'symbol value');
    expect(cache.get(sym)).toBe('symbol value');
    expect(cache.has(sym)).toBe(true);
  });

  it('size stays correct with rapid operations', () => {
    const cache = createCache<string, number>({ maxEntries: 100 });
    for (let i = 0; i < 150; i++) {
      cache.set(`key${i}`, i);
    }
    expect(cache.size).toBe(100);
    // First 50 should be evicted
    for (let i = 0; i < 50; i++) {
      expect(cache.has(`key${i}`)).toBe(false);
    }
    for (let i = 50; i < 150; i++) {
      expect(cache.has(`key${i}`)).toBe(true);
    }
  });
});