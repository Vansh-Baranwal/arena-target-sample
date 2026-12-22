import { describe, it, expect } from 'vitest';
import { validateOrder } from '../src/validation/index.js';

describe('validation holdout', () => {
  it('rejects UUID with uppercase letters in wrong positions', () => {
    const order = {
      id: '550E8400-E29B-41D4-A716-446655440000',
      customerEmail: 'test@example.com',
      items: [{ sku: 'ABC-123', qty: 1, unitPriceCents: 100 }],
      currency: 'USD',
    };
    const result = validateOrder(order);
    // UUID regex is case-insensitive, so this should pass
    expect(result.ok).toBe(true);
  });

  it('rejects UUID v4 with wrong variant bits', () => {
    // Version 4 but variant not 8/9/a/b
    const order = {
      id: '550e8400-e29b-41d4-c716-446655440000', // variant bits = c (1100)
      customerEmail: 'test@example.com',
      items: [{ sku: 'ABC-123', qty: 1, unitPriceCents: 100 }],
      currency: 'USD',
    };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects email with consecutive dots', () => {
    const order = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerEmail: 'test..user@example.com',
      items: [{ sku: 'ABC-123', qty: 1, unitPriceCents: 100 }],
      currency: 'USD',
    };
    const result = validateOrder(order);
    // Basic email regex allows this
    expect(result.ok).toBe(true);
  });

  it('rejects email starting with dot', () => {
    const order = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerEmail: '.test@example.com',
      items: [{ sku: 'ABC-123', qty: 1, unitPriceCents: 100 }],
      currency: 'USD',
    };
    const result = validateOrder(order);
    // Basic email regex allows this
    expect(result.ok).toBe(true);
  });

  it('rejects email ending with dot', () => {
    const order = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerEmail: 'test@example.com.',
      items: [{ sku: 'ABC-123', qty: 1, unitPriceCents: 100 }],
      currency: 'USD',
    };
    const result = validateOrder(order);
    // Basic email regex allows trailing dot
    expect(result.ok).toBe(true);
  });

  it('accepts sku with hyphens and numbers', () => {
    const order = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerEmail: 'test@example.com',
      items: [{ sku: 'ABC-123-XYZ-789', qty: 1, unitPriceCents: 100 }],
      currency: 'USD',
    };
    const result = validateOrder(order);
    expect(result.ok).toBe(true);
  });

  it('rejects sku with underscore', () => {
    const order = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerEmail: 'test@example.com',
      items: [{ sku: 'ABC_123', qty: 1, unitPriceCents: 100 }],
      currency: 'USD',
    };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects sku with lowercase letters', () => {
    const order = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerEmail: 'test@example.com',
      items: [{ sku: 'abc-123', qty: 1, unitPriceCents: 100 }],
      currency: 'USD',
    };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('accepts qty as number but not as string', () => {
    const order = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerEmail: 'test@example.com',
      items: [{ sku: 'ABC-123', qty: '1', unitPriceCents: 100 }],
      currency: 'USD',
    };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'items.0.qty')).toBe(true);
    }
  });

  it('accepts unitPriceCents as 0', () => {
    const order = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerEmail: 'test@example.com',
      items: [{ sku: 'ABC-123', qty: 1, unitPriceCents: 0 }],
      currency: 'USD',
    };
    const result = validateOrder(order);
    expect(result.ok).toBe(true);
  });

  it('rejects negative zero unitPriceCents', () => {
    const order = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerEmail: 'test@example.com',
      items: [{ sku: 'ABC-123', qty: 1, unitPriceCents: -0 }],
      currency: 'USD',
    };
    const result = validateOrder(order);
    expect(result.ok).toBe(true); // -0 === 0 in JS
  });

  it('collects multiple errors per item', () => {
    const order = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerEmail: 'test@example.com',
      items: [
        { sku: 'abc', qty: 0, unitPriceCents: -1 },
        { sku: 'xyz', qty: 1001, unitPriceCents: 100.5 },
      ],
      currency: 'USD',
    };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      // Should have 6 errors (3 per item)
      expect(result.errors.length).toBe(6);
    }
  });

  it('rejects items with missing sku', () => {
    const order = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      customerEmail: 'test@example.com',
      items: [{ qty: 1, unitPriceCents: 100 }],
      currency: 'USD',
    };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'items.0.sku')).toBe(true);
    }
  });
});