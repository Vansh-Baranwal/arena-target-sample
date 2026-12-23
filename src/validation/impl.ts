import type { ValidateOrder, ValidationResult, Order, OrderItem } from './index.js';
import { z } from 'zod';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const SKU_REGEX = /^[A-Z0-9-]{3,20}$/;
const ALLOWED_CURRENCIES = ['USD', 'EUR', 'INR'] as const;
const ALLOWED_ORDER_KEYS = ['id', 'customerEmail', 'items', 'currency', 'note'];
const ALLOWED_ITEM_KEYS = ['sku', 'qty', 'unitPriceCents'];

const orderItemSchema = z.object({
  sku: z.string().regex(SKU_REGEX, 'must match ^[A-Z0-9-]{3,20}$'),
  qty: z.number().int().min(1).max(1000),
  unitPriceCents: z.number().int().min(0),
});

const orderSchema = z.object({
  id: z.string().regex(UUID_V4_REGEX, 'must be a valid UUID v4'),
  customerEmail: z.string().regex(EMAIL_REGEX, 'must be a valid email'),
  items: z.array(orderItemSchema).min(1).max(100),
  currency: z.enum(ALLOWED_CURRENCIES),
  note: z.string().max(500).optional(),
});

function checkUnknownKeys(obj: unknown, allowedKeys: string[], pathPrefix: string): { path: string; message: string }[] {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return [];
  const errors: { path: string; message: string }[] = [];
  for (const key of Object.keys(obj)) {
    if (!allowedKeys.includes(key)) {
      const path = pathPrefix ? `${pathPrefix}.${key}` : key;
      errors.push({ path, message: 'unknown field' });
    }
  }
  return errors;
}

export function validateOrder(input: unknown): ValidationResult {
  // First check for unknown keys at top level on raw input
  const unknownKeyErrors = checkUnknownKeys(input, ALLOWED_ORDER_KEYS, '');
  
  // Check for unknown keys in items on raw input
  let itemUnknownErrors: { path: string; message: string }[] = [];
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    const items = (input as Record<string, unknown>).items;
    if (Array.isArray(items)) {
      for (let i = 0; i < items.length; i++) {
        itemUnknownErrors.push(...checkUnknownKeys(items[i], ALLOWED_ITEM_KEYS, `items.${i}`));
      }
    }
  }
  
  const allUnknownErrors = [...unknownKeyErrors, ...itemUnknownErrors];
  
  const result = orderSchema.safeParse(input);
  
  if (result.success) {
    if (allUnknownErrors.length > 0) {
      return { ok: false, errors: allUnknownErrors };
    }
    return {
      ok: true,
      value: result.data as Order,
    };
  }

  const zodErrors = result.error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));

  // Handle non-object input specially
  if (!result.success && result.error.issues.some(i => i.code === 'invalid_type' && i.expected === 'object')) {
    return {
      ok: false,
      errors: [{ path: '', message: 'input must be an object' }],
    };
  }

  // Combine unknown key errors with zod errors
  const allErrors = [...allUnknownErrors, ...zodErrors];
  return { ok: false, errors: allErrors };
}