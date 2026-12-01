import type { Currency } from '../domain/types';

/** DEMO kurslar: 1 birlik necha so'm. Haqiqiy kurs bank API'sidan olinadi. */
export const UZS_PER_UNIT: Record<Currency, number> = {
  UZS: 1,
  USD: 12000,
  EUR: 13900,
  RUB: 150,
  KRW: 8.4,
  KZT: 23,
  TRY: 285,
  AED: 3270,
};

/** DEMO komissiya: o'tkaziladigan har bir ulushdan 1%. */
export const FEE_BASIS_POINTS = 100;

export function convert(amount: number, from: Currency, to: Currency): number {
  if (from === to) return amount;
  return Math.floor((amount * UZS_PER_UNIT[from]) / UZS_PER_UNIT[to]);
}
