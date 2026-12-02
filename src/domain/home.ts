import { FEE_BASIS_POINTS, MARGIN_BASIS_POINTS, UZS_PER_UNIT } from '../services/rates';
import { MINOR } from './money';
import type { Currency, Dues, Home, Tax, TaxKind, UtilityKind } from './types';

const DAY = 24 * 60 * 60 * 1000;

export const UTILITY_KINDS: UtilityKind[] = [
  'electricity',
  'gas',
  'water',
  'trash',
  'heating',
  'internet',
];
export const TAX_KINDS: TaxKind[] = ['land', 'property', 'vehicle', 'income'];

/** Muddatga shuncha kun qolganda "yaqin" deb belgilanadi. */
export const SOON_DAYS = 10;

export type DueStatus = 'paid' | 'ok' | 'soon' | 'overdue';

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Muddatgacha necha kun (o'tib ketgan bo'lsa manfiy). */
export function daysUntil(dueDate: string, now: Date): number {
  return Math.round((startOfDay(new Date(dueDate)).getTime() - startOfDay(now).getTime()) / DAY);
}

export function dueStatus(item: Dues, now: Date): DueStatus {
  if (item.due <= 0) return 'paid';
  const days = daysUntil(item.dueDate, now);
  return days < 0 ? 'overdue' : days <= SOON_DAYS ? 'soon' : 'ok';
}

const RANGE_SOM: Record<UtilityKind, [number, number]> = {
  electricity: [80000, 320000],
  gas: [30000, 150000],
  water: [20000, 90000],
  trash: [8000, 25000],
  heating: [60000, 220000],
  internet: [90000, 150000],
};

/** DEMO: hisob raqamidan doimiy (bir xil) qarz va muddat hosil qiladi. Haqiqiyda provayder API'si. */
export function mockDue(kind: UtilityKind, account: string, now: Date): Dues {
  const hash = [...account].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const [low, high] = RANGE_SOM[kind];
  const som = low + (hash % ((high - low) / 100)) * 100;
  const offset = (hash % 24) - 8;
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
  // Ba'zi hisoblar to'langan bo'ladi.
  return { due: hash % 7 === 0 ? 0 : som * MINOR, dueDate: date.toISOString() };
}

/**
 * To'lov uchun yechiladigan summa yuborish valyutasida. Kommunal va soliq so'mda, karta
 * esa chet el valyutasida bo'lishi mumkin. Komissiya 0%: faqat kurs marjasi (ochiq ko'rsatiladi).
 * Yuqoriga yaxlitlanadi: bank kam yechmaydi.
 */
export function payCost(amountUzs: number, from: Currency) {
  const market = from === 'UZS' ? amountUzs : Math.ceil(amountUzs / UZS_PER_UNIT[from]);
  const base =
    from === 'UZS'
      ? amountUzs
      : Math.ceil(amountUzs / ((UZS_PER_UNIT[from] * (10000 - MARGIN_BASIS_POINTS)) / 10000));
  const fee = Math.ceil((base * FEE_BASIS_POINTS) / 10000);
  return { market, base, margin: base - market, fee, total: base + fee };
}

export interface DueItem {
  kind: 'utility' | 'tax';
  id: string;
  type: UtilityKind | TaxKind;
  label: string;
  due: number;
  dueDate: string;
  status: Exclude<DueStatus, 'paid'>;
  days: number;
}

/** To'lanmagan hammasi, avval muddati o'tganlari. */
export function allDues(homes: Home[], taxes: Tax[], now: Date): DueItem[] {
  const items: DueItem[] = [];
  for (const home of homes) {
    for (const u of home.utilities) {
      const status = dueStatus(u, now);
      if (status !== 'paid') {
        items.push({
          kind: 'utility',
          id: u.id,
          type: u.kind,
          label: home.name,
          due: u.due,
          dueDate: u.dueDate,
          status,
          days: daysUntil(u.dueDate, now),
        });
      }
    }
  }
  for (const t of taxes) {
    const status = dueStatus(t, now);
    if (status !== 'paid') {
      items.push({
        kind: 'tax',
        id: t.id,
        type: t.kind,
        label: t.period,
        due: t.due,
        dueDate: t.dueDate,
        status,
        days: daysUntil(t.dueDate, now),
      });
    }
  }
  return items.sort((a, b) => a.days - b.days);
}

export function dueTotals(items: DueItem[]) {
  const sum = (keep: (i: DueItem) => boolean) =>
    items.filter(keep).reduce((total, i) => total + i.due, 0);
  return {
    total: sum(() => true),
    overdue: sum((i) => i.status === 'overdue'),
    overdueTax: sum((i) => i.status === 'overdue' && i.kind === 'tax'),
    soonCount: items.filter((i) => i.status === 'soon').length,
  };
}

/** To'lovni qo'llaydi: qarz kamayadi, ortig'i hisobga olinmaydi. */
export function settle(
  homes: Home[],
  taxes: Tax[],
  kind: 'utility' | 'tax',
  id: string,
  amount: number,
) {
  let applied = 0;
  const take = <T extends Dues>(item: T): T => {
    applied = Math.min(Math.max(0, amount), item.due);
    return { ...item, due: item.due - applied };
  };
  return {
    homes:
      kind === 'utility'
        ? homes.map((h) => ({
            ...h,
            utilities: h.utilities.map((u) => (u.id === id ? take(u) : u)),
          }))
        : homes,
    taxes: kind === 'tax' ? taxes.map((t) => (t.id === id ? take(t) : t)) : taxes,
    applied,
  };
}
