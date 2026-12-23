export type Order = {
  id: string;
  customerEmail: string;
  items: OrderItem[];
  currency: 'USD' | 'EUR' | 'INR';
  note?: string;
};

export type OrderItem = {
  sku: string;
  qty: number;
  unitPriceCents: number;
};

export type ValidationResult =
  | { ok: true; value: Order }
  | { ok: false; errors: { path: string; message: string }[] };

export type ValidateOrder = (input: unknown) => ValidationResult;

export { validateOrder } from './impl.js';