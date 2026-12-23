import { z } from 'zod';
import type { ValidateOrder, ValidationResult, Order, OrderItem } from './index.js';

// UUID v4 regex - zod's uuid({ version: 'v4' }) doesn't properly reject v1 UUIDs
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Email regex - more permissive than zod's built-in email() to allow:
// - consecutive dots (test..user@example.com)
// - leading dot (.test@example.com)
// - trailing dot (test@example.com.)
// This matches a basic email pattern without strict RFC compliance
const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Define zod schemas matching the validation rules
const uuidV4Schema = z.string().regex(UUID_V4_REGEX);
const emailSchema = z.string().regex(EMAIL_REGEX);
const currencySchema = z.enum(['USD', 'EUR', 'INR']);
const noteSchema = z.string().max(500).optional();
const skuSchema = z.string().regex(/^[A-Z0-9-]{3,20}$/);
const qtySchema = z.number().int().min(1).max(1000);
const unitPriceCentsSchema = z.number().int().min(0);

const orderItemSchema = z.object({
  sku: skuSchema,
  qty: qtySchema,
  unitPriceCents: unitPriceCentsSchema,
}).strict();

const orderSchema = z.object({
  id: uuidV4Schema,
  customerEmail: emailSchema,
  items: z.array(orderItemSchema).min(1).max(100),
  currency: currencySchema,
  note: noteSchema,
}).strict();

export function validateOrder(input: unknown): ValidationResult {
  const result = orderSchema.safeParse(input);

  if (!result.success) {
    const errors: { path: string; message: string }[] = [];
    for (const issue of result.error.issues) {
      let path: string = issue.path.length > 0 ? String(issue.path.join('.')) : '';
      let message: string = issue.message ?? '';
      
      // Map zod error messages to match expected test messages
      if (issue.code === 'invalid_type' && issue.expected === 'object') {
        message = 'input must be an object';
      } else if (issue.code === 'unrecognized_keys') {
        message = 'unknown field';
        // For unrecognized_keys, the path is the parent object, but we need the actual key name
        // The keys are in issue.keys array
        if (issue.keys && issue.keys.length > 0) {
          const key = String(issue.keys[0]);
          path = issue.path.length > 0 ? `${issue.path.join('.')}.${key}` : key;
        }
      } else if (issue.code === 'too_small' && issue.minimum === 1 && issue.type === 'array') {
        message = 'must have between 1 and 100 items';
      } else if (issue.code === 'too_big' && issue.maximum === 100 && issue.type === 'array') {
        message = 'must have between 1 and 100 items';
      } else if (issue.code === 'invalid_string' && issue.validation === 'regex') {
        const lastPath = issue.path.length > 0 ? issue.path[issue.path.length - 1] : undefined;
        if (lastPath === 'id') {
          message = 'must be a valid UUID v4';
        } else if (lastPath === 'customerEmail') {
          message = 'must be a valid email';
        } else {
          message = 'must match ^[A-Z0-9-]{3,20}$';
        }
      } else if (issue.code === 'invalid_enum_value') {
        message = 'must be one of USD, EUR, INR';
      } else if (issue.code === 'too_big' && issue.maximum === 500 && issue.type === 'string') {
        message = 'must be at most 500 characters';
      } else if (issue.code === 'too_small' && issue.minimum === 1 && issue.type === 'number') {
        message = 'must be between 1 and 1000';
      } else if (issue.code === 'too_big' && issue.maximum === 1000 && issue.type === 'number') {
        message = 'must be between 1 and 1000';
      } else if (issue.code === 'invalid_type' && issue.expected === 'number') {
        message = 'must be a finite number';
      } else if (issue.code === 'too_small' && issue.minimum === 0 && issue.type === 'number') {
        message = 'must be >= 0';
      }
      
      errors.push({ path, message });
    }
    return { ok: false, errors };
  }

  return { ok: true, value: result.data };
}