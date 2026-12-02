import { convert } from '../services/rates';
import { savedInPeriod } from './goals';
import type { Currency, Goal, Transfer, Tx, TxType } from './types';

const DAY = 24 * 60 * 60 * 1000;

function sumTx(txs: Tx[], type: TxType, base: Currency, keep: (t: Tx) => boolean): number {
  return txs
    .filter((t) => t.type === type && keep(t))
    .reduce((sum, t) => sum + convert(t.amount, t.currency, base), 0);
}

/** Xulosa kalendar oyi bo'yicha emas, oylik davri (payday -> payday) bo'yicha. */
export function periodSummary(
  txs: Tx[],
  transfers: Transfer[],
  base: Currency,
  payday: number,
  now: Date,
  goals: Goal[] = [],
) {
  const { start, next } = payCycle(payday, now);
  const prevStart = payCycle(payday, new Date(start.getTime() - 1)).start;
  const within = (from: Date, to: Date) => (t: { date: string }) => {
    const d = new Date(t.date);
    return d >= from && d < to;
  };
  const current = within(start, next);
  const expense = sumTx(txs, 'expense', base, current);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((today.getTime() - start.getTime()) / DAY) + 1;

  // O'tkazma va seyf xarajat hisoblanmaydi, alohida ko'rsatiladi.
  let sent = 0;
  let saved = 0;
  for (const transfer of transfers.filter(current)) {
    for (const item of transfer.items) {
      const value = convert(item.amount, transfer.currency, base);
      if (item.kind === 'safe') saved += value;
      else if (item.kind !== 'self') sent += value;
    }
  }

  return {
    income: sumTx(txs, 'income', base, current),
    expense,
    prevExpense: sumTx(txs, 'expense', base, within(prevStart, start)),
    dailyAverage: Math.round(expense / days),
    sent,
    saved: saved + savedInPeriod(goals, base, start, next),
  };
}

/** Oyda bunday kun bo'lmasa (masalan 31), oyning oxirgi kuni olinadi. */
function paydayIn(year: number, month: number, day: number): Date {
  const last = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(day, last));
}

export function payCycle(payday: number, now: Date) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thisMonth = paydayIn(today.getFullYear(), today.getMonth(), payday);
  const started = thisMonth <= today;
  const start = started ? thisMonth : paydayIn(today.getFullYear(), today.getMonth() - 1, payday);
  const next = started ? paydayIn(today.getFullYear(), today.getMonth() + 1, payday) : thisMonth;
  return { start, next, daysLeft: Math.round((next.getTime() - today.getTime()) / DAY) };
}

/** Bitta odamga yuborishdan farqli: oylikni taqsimlash. */
export function isSplit(transfer: Transfer): boolean {
  return !transfer.items.some((i) => i.relation);
}

/**
 * Bugungi limit = (shu davrdagi o'z ulushi - bugungacha ishlatilgani) / qolgan kunlar.
 * Ishlatilgan: xarajatlar, taqsimotdan keyingi bittalab o'tkazmalar va ulushga
 * sig'may qolgan oldingi o'tkazmalar. Shu davrda taqsimlanmagan bo'lsa null.
 */
export function dailyLimit(
  txs: Tx[],
  transfers: Transfer[],
  base: Currency,
  payday: number,
  now: Date,
) {
  const { start, daysLeft } = payCycle(payday, now);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const cycle = transfers.filter((t) => new Date(t.date) >= start);
  const splits = cycle.filter(isSplit);
  if (splits.length === 0) return null;

  const money = (t: Transfer, amount: number) => convert(amount, t.currency, base);
  const budget = splits.reduce(
    (sum, t) =>
      sum +
      money(t, t.spent ?? 0) +
      t.items.filter((i) => i.kind === 'self').reduce((s, i) => s + money(t, i.amount), 0),
    0,
  );

  const firstSplit = Math.min(...splits.map((t) => new Date(t.date).getTime()));
  const later = cycle.filter((t) => !isSplit(t) && new Date(t.date).getTime() >= firstSplit);
  const sentBy = (keep: (date: Date) => boolean) =>
    later.filter((t) => keep(new Date(t.date))).reduce((sum, t) => sum + money(t, t.total), 0);

  const before =
    sumTx(txs, 'expense', base, (t) => new Date(t.date) >= start && new Date(t.date) < today) +
    sentBy((d) => d < today) +
    splits.reduce((sum, t) => sum + money(t, t.extra ?? 0), 0);
  const spentToday =
    sumTx(txs, 'expense', base, (t) => new Date(t.date) >= today) + sentBy((d) => d >= today);
  const perDay = Math.floor(Math.max(0, budget - before) / daysLeft);

  return {
    remaining: budget - before - spentToday,
    today: Math.max(0, perDay - spentToday),
    daysLeft,
  };
}
