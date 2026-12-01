import type { Currency } from './types';

/** Barcha summalar butun sonda, 1 birlik = 100 minimal birlik. */
export const MINOR = 100;

/** "1 000,50" -> 100050. Noto'g'ri yoki manfiy kiritma uchun null. */
export function parseAmount(input: string): number | null {
  const clean = input.replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null;
  const minor = Math.round(Number(clean) * MINOR);
  return Number.isSafeInteger(minor) ? minor : null;
}

export function formatNumber(minor: number): string {
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(Math.round(minor));
  const whole = String(Math.floor(abs / MINOR)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const frac = abs % MINOR;
  return frac ? `${sign}${whole}.${String(frac).padStart(2, '0')}` : `${sign}${whole}`;
}

export function formatMoney(minor: number, currency: Currency): string {
  return `${formatNumber(minor)} ${currency}`;
}
