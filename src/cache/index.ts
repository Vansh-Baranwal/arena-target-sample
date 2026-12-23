export interface Cache<K, V> {
  get(key: K): V | undefined;
  set(key: K, value: V): void;
  has(key: K): boolean;
  delete(key: K): boolean;
  clear(): void;
  readonly size: number;
}

export type CreateCache = <K, V>(options: { maxEntries: number }) => Cache<K, V>;

export { createCache } from './impl.js';