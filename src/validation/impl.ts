import { z } from 'zod';
import type { ValidateOrder, ValidationResult, Order, OrderItem } from './index.js';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const SKU_REGEX = /^[A-Z0-9-]{3,20}$/;

const OrderItemSchema = z.object({
  sku: z.string().regex(SKU_REGEX, 'must match ^[A-Z0-9-]{3,20}$'),
  qty: z.number().int().min(1).max(1000),
  unitPriceCents: z.number().int().min(0),
}).strict();

const OrderSchema = z.object({
  id: z.string(),
  customerEmail: z.string(),
  items: z.array(OrderItemSchema).min(1).max(100),
  currency: z.string(),
  note: z.string().max(500).optional(),
}).strict();

export const validateOrder: ValidateOrder = (input: unknown): ValidationResult => {
  // Check if input is a plain object first
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: [{ path: '', message: 'input must be an object' }] };
  }

  const result = OrderSchema.safeParse(input);

  if (!result.success) {
    const errors: { path: string; message: string }[] = [];
    for (const issue of result.error.issues) {
      const path = issue.path.length === 0 ? '' : issue.path.join('.');
      let message = issue.message;

      // Normalize error messages to match expected format
      if (issue.code === 'unrecognized_keys') {
        for (const key of issue.keys) {
          const keyPath = path === '' ? key : `${path}.${key}`;
          errors.push({ path: keyPath, message: 'unknown field' });
        }
        continue;
      }

      if (path === 'id' && issue.code === 'invalid_type') {
        message = 'must be a string';
      } else if (path === 'customerEmail' && issue.code === 'invalid_type') {
        message = 'must be a string';
      } else if (path === 'currency' && issue.code === 'invalid_type') {
        message = 'must be a string';
      } else if (path === 'items' && issue.code === 'invalid_type') {
        message = 'must be an array';
      } else if (path.startsWith('items.') && path.endsWith('.sku') && issue.code === 'invalid_type') {
        message = 'must be a string';
      } else if (path.startsWith('items.') && path.endsWith('.qty') && issue.code === 'invalid_type') {
        message = 'must be a finite number';
      } else if (path.startsWith('items.') && path.endsWith('.unitPriceCents') && issue.code === 'invalid_type') {
        message = 'must be a finite number';
      }

      errors.push({ path, message });
    }

    // Additional custom validations on the raw input
    const data = input as Record<string, unknown>;

    // Validate UUID v4
    if (data.id !== undefined && typeof data.id === 'string') {
      if (!UUID_V4_REGEX.test(data.id)) {
        errors.push({ path: 'id', message: 'must be a valid UUID v4' });
      }
    }

    // Validate email
    if (data.customerEmail !== undefined && typeof data.customerEmail === 'string') {
      if (!EMAIL_REGEX.test(data.customerEmail)) {
        errors.push({ path: 'customerEmail', message: 'must be a valid email' });
      }
    }

    // Validate currency
    if (data.currency !== undefined && typeof data.currency === 'string') {
      if (!['USD', 'EUR', 'INR'].includes(data.currency)) {
        errors.push({ path: 'currency', message: 'must be one of USD, EUR, INR' });
      }
    }

    // Validate items array content
    if (Array.isArray(data.items)) {
      for (let i = 0; i < data.items.length; i++) {
        const item = data.items[i];
        const itemPath = `items.${i}`;

        if (item && typeof item === 'object' && !Array.isArray(item)) {
          // Validate qty integer
          if (item.qty !== undefined && (typeof item.qty !== 'number' || !Number.isInteger(item.qty))) {
            errors.push({ path: `${itemPath}.qty`, message: 'must be an integer' });
          } else if (typeof item.qty === 'number' && (item.qty < 1 || item.qty > 1000)) {
            errors.push({ path: `${itemPath}.qty`, message: 'must be between 1 and 1000' });
          }

          // Validate unitPriceCents integer
          if (item.unitPriceCents !== undefined && (typeof item.unitPriceCents !== 'number' || !Number.isInteger(item.unitPriceCents))) {
            errors.push({ path: `${itemPath}.unitPriceCents`, message: 'must be an integer' });
          } else if (typeof item.unitPriceCents === 'number' && item.unitPriceCents < 0) {
            errors.push({ path: `${itemPath}.unitPriceCents`, message: 'must be >= 0' });
          }
        }
      }
    }

    // Deduplicate errors (keep first occurrence of each path)
    const seen = new Set<string>();
    const deduped = errors.filter(e => {
      if (seen.has(e.path)) return false;
      seen.add(e.path);
      return true;
    });

    return { ok: false, errors: deduped };
  }

  // Additional validations that pass through zod but need custom checks
  const data = result.data;

  // Validate UUID v4
  if (!UUID_V4_REGEX.test(data.id)) {
    return { ok: false, errors: [{ path: 'id', message: 'must be a valid UUID v4' }] };
  }

  // Validate email
  if (!EMAIL_REGEX.test(data.customerEmail)) {
    return { ok: false, errors: [{ path: 'customerEmail', message: 'must be a valid email' }] };
  }

  // Validate currency
  if (!['USD', 'EUR', 'INR'].includes(data.currency)) {
    return { ok: false, errors: [{ path: 'currency', message: 'must be one of USD, EUR, INR' }] };
  }

  return { ok: true, value: data as Order };
};