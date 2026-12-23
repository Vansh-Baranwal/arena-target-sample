import { describe, it, expect } from 'vitest';
import { validateOrder, type Order } from '../../src/validation/index.js';

describe('validation contract', () => {
  const validOrder: Order = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    customerEmail: 'test@example.com',
    items: [
      { sku: 'ABC-123', qty: 1, unitPriceCents: 1000 },
    ],
    currency: 'USD',
  };

  it('accepts a valid minimal order', () => {
    const result = validateOrder(validOrder);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual(validOrder);
    }
  });

  it('accepts valid order with note', () => {
    const order = { ...validOrder, note: 'Please deliver soon' };
    const result = validateOrder(order);
    expect(result.ok).toBe(true);
  });

  it('accepts valid order with multiple items', () => {
    const order = {
      ...validOrder,
      items: [
        { sku: 'ABC-123', qty: 1, unitPriceCents: 1000 },
        { sku: 'XYZ-789', qty: 5, unitPriceCents: 2000 },
      ],
    };
    const result = validateOrder(order);
    expect(result.ok).toBe(true);
  });

  it('accepts all three currencies', () => {
    for (const currency of ['USD', 'EUR', 'INR'] as const) {
      const order = { ...validOrder, currency };
      const result = validateOrder(order);
      expect(result.ok).toBe(true);
    }
  });

  it('accepts max items (100)', () => {
    const items = Array.from({ length: 100 }, (_, i) => ({
      sku: `SKU-${i}`,
      qty: 1,
      unitPriceCents: 100,
    }));
    const order = { ...validOrder, items };
    const result = validateOrder(order);
    expect(result.ok).toBe(true);
  });

  it('accepts max qty (1000)', () => {
    const order = { ...validOrder, items: [{ sku: 'ABC-123', qty: 1000, unitPriceCents: 100 }] };
    const result = validateOrder(order);
    expect(result.ok).toBe(true);
  });

  it('accepts max unitPriceCents', () => {
    const order = { ...validOrder, items: [{ sku: 'ABC-123', qty: 1, unitPriceCents: 999999999 }] };
    const result = validateOrder(order);
    expect(result.ok).toBe(true);
  });

  it('accepts max note length (500)', () => {
    const order = { ...validOrder, note: 'x'.repeat(500) };
    const result = validateOrder(order);
    expect(result.ok).toBe(true);
  });

  it('rejects non-object input', () => {
    const result = validateOrder('not an object');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === '' && e.message === 'input must be an object')).toBe(true);
    }
  });

  it('rejects null input', () => {
    const result = validateOrder(null);
    expect(result.ok).toBe(false);
  });

  it('rejects array input', () => {
    const result = validateOrder([]);
    expect(result.ok).toBe(false);
  });

  it('rejects unknown top-level fields', () => {
    const result = validateOrder({ ...validOrder, extraField: 'bad' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'extraField' && e.message === 'unknown field')).toBe(true);
    }
  });

  it('rejects invalid UUID', () => {
    const order = { ...validOrder, id: 'not-a-uuid' };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'id' && e.message.includes('UUID'))).toBe(true);
    }
  });

  it('rejects UUID v1 (not v4)', () => {
    const order = { ...validOrder, id: '550e8400-e29b-11d4-a716-446655440000' };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects missing id', () => {
    const { id, ...order } = validOrder;
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'id')).toBe(true);
    }
  });

  it('rejects invalid email', () => {
    const order = { ...validOrder, customerEmail: 'not-an-email' };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'customerEmail')).toBe(true);
    }
  });

  it('rejects missing email', () => {
    const { customerEmail, ...order } = validOrder;
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects invalid currency', () => {
    const order = { ...validOrder, currency: 'GBP' };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'currency')).toBe(true);
    }
  });

  it('rejects missing currency', () => {
    const { currency, ...order } = validOrder;
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects note too long (501 chars)', () => {
    const order = { ...validOrder, note: 'x'.repeat(501) };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'note' && e.message.includes('500'))).toBe(true);
    }
  });

  it('rejects empty items array', () => {
    const order = { ...validOrder, items: [] };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'items')).toBe(true);
    }
  });

  it('rejects too many items (101)', () => {
    const items = Array.from({ length: 101 }, (_, i) => ({
      sku: `SKU-${i}`,
      qty: 1,
      unitPriceCents: 100,
    }));
    const order = { ...validOrder, items };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects non-array items', () => {
    const order = { ...validOrder, items: 'not an array' };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects invalid sku format', () => {
    const order = { ...validOrder, items: [{ sku: 'abc', qty: 1, unitPriceCents: 100 }] };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'items.0.sku')).toBe(true);
    }
  });

  it('rejects sku too short', () => {
    const order = { ...validOrder, items: [{ sku: 'AB', qty: 1, unitPriceCents: 100 }] };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects sku too long', () => {
    const order = { ...validOrder, items: [{ sku: 'A'.repeat(21), qty: 1, unitPriceCents: 100 }] };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects qty < 1', () => {
    const order = { ...validOrder, items: [{ sku: 'ABC-123', qty: 0, unitPriceCents: 100 }] };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'items.0.qty')).toBe(true);
    }
  });

  it('rejects qty > 1000', () => {
    const order = { ...validOrder, items: [{ sku: 'ABC-123', qty: 1001, unitPriceCents: 100 }] };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects non-integer qty', () => {
    const order = { ...validOrder, items: [{ sku: 'ABC-123', qty: 1.5, unitPriceCents: 100 }] };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects missing qty', () => {
    const order = { ...validOrder, items: [{ sku: 'ABC-123', unitPriceCents: 100 }] };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects unitPriceCents < 0', () => {
    const order = { ...validOrder, items: [{ sku: 'ABC-123', qty: 1, unitPriceCents: -1 }] };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'items.0.unitPriceCents')).toBe(true);
    }
  });

  it('rejects non-integer unitPriceCents', () => {
    const order = { ...validOrder, items: [{ sku: 'ABC-123', qty: 1, unitPriceCents: 100.5 }] };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
  });

  it('rejects unknown fields in item', () => {
    const order = {
      ...validOrder,
      items: [{ sku: 'ABC-123', qty: 1, unitPriceCents: 100, extra: 'bad' }],
    };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.path === 'items.0.extra')).toBe(true);
    }
  });

  it('collects all errors for completely invalid input', () => {
    const result = validateOrder({});
    expect(result.ok).toBe(false);
    if (!result.ok) {
      // Should have errors for all required fields
      expect(result.errors.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('uses dot/index path format for nested errors', () => {
    const order = {
      ...validOrder,
      items: [
        { sku: 'abc', qty: 0, unitPriceCents: -1 },
        { sku: 'XYZ', qty: 1001, unitPriceCents: 100.5 },
      ],
    };
    const result = validateOrder(order);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = result.errors.map((e) => e.path);
      expect(paths).toContain('items.0.sku');
      expect(paths).toContain('items.0.qty');
      expect(paths).toContain('items.0.unitPriceCents');
      // 'XYZ' is a valid SKU (uppercase, 3 chars), so no error for items.1.sku
      expect(paths).toContain('items.1.qty');
      expect(paths).toContain('items.1.unitPriceCents');
      // Should have exactly 5 errors
      expect(paths.length).toBe(5);
    }
  });
});