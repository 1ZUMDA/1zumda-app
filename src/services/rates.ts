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

/** Komissiya yo'q: 1ZUMDA o'tkazmadan komissiya olmaydi. */
export const FEE_BASIS_POINTS = 0;

/** Daromad: bozor kursidan shuncha past kurs beriladi (100 = 1%). Foydalanuvchiga ochiq ko'rsatiladi. */
export const MARGIN_BASIS_POINTS = 100;

/** Mijoz kursi: valyuta almashganda bozor kursidan marja ayiriladi. Bir xil valyutada marja yo'q. */
export function convertWithMargin(amount: number, from: Currency, to: Currency): number {
  if (from === to) return amount;
  return Math.floor(
    (((amount * UZS_PER_UNIT[from]) / UZS_PER_UNIT[to]) * (10000 - MARGIN_BASIS_POINTS)) / 10000,
  );
}

/** Marja summasi (kirish valyutasida). Valyuta almashmasa 0. */
export function marginOf(amount: number, from: Currency, to: Currency): number {
  return from === to ? 0 : Math.round((amount * MARGIN_BASIS_POINTS) / 10000);
}

export function convert(amount: number, from: Currency, to: Currency): number {
  if (from === to) return amount;
  return Math.floor((amount * UZS_PER_UNIT[from]) / UZS_PER_UNIT[to]);
}
