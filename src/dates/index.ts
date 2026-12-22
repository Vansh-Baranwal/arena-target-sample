export type DatePattern =
  | 'yyyy-MM-dd'
  | 'dd/MM/yyyy'
  | 'MMM d, yyyy'
  | 'yyyy-MM-dd HH:mm';

export type FormatDate = (date: Date, pattern: DatePattern, timeZone: string) => string;
export type ParseIsoDate = (s: string) => Date | null;
export type ToZonedParts = (date: Date, timeZone: string) => { year: number; month: number; day: number; hour: number; minute: number };

export { formatDate, parseIsoDate, toZonedParts } from './impl.js';