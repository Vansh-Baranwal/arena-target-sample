import type { ValidateOrder, ValidationResult, Order, OrderItem } from './index.js';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const SKU_REGEX = /^[A-Z0-9-]{3,20}$/;
const ALLOWED_CURRENCIES = new Set(['USD', 'EUR', 'INR']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function checkString(value: unknown, path: string, errors: { path: string; message: string }[]): string | null {
  if (typeof value !== 'string') {
    errors.push({ path, message: 'must be a string' });
    return null;
  }
  return value;
}

function checkNumber(value: unknown, path: string, errors: { path: string; message: string }[]): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    errors.push({ path, message: 'must be a finite number' });
    return null;
  }
  return value;
}

function checkInteger(value: unknown, path: string, errors: { path: string; message: string }[]): number | null {
  const num = checkNumber(value, path, errors);
  if (num === null) return null;
  if (!Number.isInteger(num)) {
    errors.push({ path, message: 'must be an integer' });
    return null;
  }
  return num;
}

export function validateOrder(input: unknown): ValidationResult {
  const errors: { path: string; message: string }[] = [];

  if (!isPlainObject(input)) {
    errors.push({ path: '', message: 'input must be an object' });
    return { ok: false, errors };
  }

  // Check for unknown keys
  const allowedKeys = new Set(['id', 'customerEmail', 'items', 'currency', 'note']);
  for (const key of Object.keys(input)) {
    if (!allowedKeys.has(key)) {
      errors.push({ path: key, message: 'unknown field' });
    }
  }

  // id: UUID v4
  const id = checkString(input.id, 'id', errors);
  if (id !== null && !UUID_V4_REGEX.test(id)) {
    errors.push({ path: 'id', message: 'must be a valid UUID v4' });
  }

  // customerEmail: basic email
  const customerEmail = checkString(input.customerEmail, 'customerEmail', errors);
  if (customerEmail !== null && !EMAIL_REGEX.test(customerEmail)) {
    errors.push({ path: 'customerEmail', message: 'must be a valid email' });
  }

  // currency: one of three
  const currency = checkString(input.currency, 'currency', errors);
  if (currency !== null && !ALLOWED_CURRENCIES.has(currency)) {
    errors.push({ path: 'currency', message: 'must be one of USD, EUR, INR' });
  }

  // note: optional string <= 500 chars
  if (input.note !== undefined) {
    const note = checkString(input.note, 'note', errors);
    if (note !== null && note.length > 500) {
      errors.push({ path: 'note', message: 'must be at most 500 characters' });
    }
  }

  // items: array of 1..100 items
  let items: OrderItem[] = [];
  if (!Array.isArray(input.items)) {
    errors.push({ path: 'items', message: 'must be an array' });
  } else {
    if (input.items.length < 1 || input.items.length > 100) {
      errors.push({ path: 'items', message: 'must have between 1 and 100 items' });
    }
    for (let i = 0; i < input.items.length; i++) {
      const item = input.items[i];
      const itemPath = `items.${i}`;
      if (!isPlainObject(item)) {
        errors.push({ path: itemPath, message: 'must be an object' });
        continue;
      }

      // sku
      const sku = checkString(item.sku, `${itemPath}.sku`, errors);
      if (sku !== null && !SKU_REGEX.test(sku)) {
        errors.push({ path: `${itemPath}.sku`, message: 'must match ^[A-Z0-9-]{3,20}$' });
      }

      // qty: integer 1..1000
      const qty = checkInteger(item.qty, `${itemPath}.qty`, errors);
      if (qty !== null && (qty < 1 || qty > 1000)) {
        errors.push({ path: `${itemPath}.qty`, message: 'must be between 1 and 1000' });
      }

      // unitPriceCents: integer >= 0
      const unitPriceCents = checkInteger(item.unitPriceCents, `${itemPath}.unitPriceCents`, errors);
      if (unitPriceCents !== null && unitPriceCents < 0) {
        errors.push({ path: `${itemPath}.unitPriceCents`, message: 'must be >= 0' });
      }

      // Check for unknown keys in item
      const allowedItemKeys = new Set(['sku', 'qty', 'unitPriceCents']);
      for (const key of Object.keys(item)) {
        if (!allowedItemKeys.has(key)) {
          errors.push({ path: `${itemPath}.${key}`, message: 'unknown field' });
        }
      }

      if (sku !== null && qty !== null && unitPriceCents !== null) {
        items.push({ sku, qty, unitPriceCents });
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      id: id!,
      customerEmail: customerEmail!,
      items,
      currency: currency as 'USD' | 'EUR' | 'INR',
      note: input.note as string | undefined,
    },
  };
}