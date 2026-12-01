import { convert } from '../services/rates';
import { dailyLimit } from './analytics';
import { cycleState } from './budget';
import type { Currency, Transfer, Tx } from './types';

/** Kartadan haqiqatda chiqadigan pul: "o'zim uchun" ulushi kartada qoladi. */
export function leavingAmount(transfer: Pick<Transfer, 'items'>): number {
  return transfer.items
    .filter((i) => i.kind !== 'self')
    .reduce((sum, i) => sum + i.amount, 0);
}

/**
 * Joriy oylikdan qo'lda qolgan pul. Taqsimlanmagan bo'lsa: oylik - xarajat - yuborilgan.
 * Taqsimlangan bo'lsa: o'z ulushining qoldig'i. Oylik noma'lum bo'lsa null.
 */
export function onHand(
  salary: number,
  txs: Tx[],
  transfers: Transfer[],
  base: Currency,
  payday: number,
  now: Date,
): number | null {
  const cycle = cycleState(txs, transfers, base, payday, now);
  if (cycle.split) return dailyLimit(txs, transfers, base, payday, now)?.remaining ?? null;
  if (salary === 0) return null;
  const sent = Object.values(cycle.prepaid).reduce((sum, v) => sum + v, 0);
  return salary - cycle.spent - sent;
}

/** Seyfga shu paytgacha yig'ilgan pul, qabul valyutasida. */
export function safeTotal(transfers: Transfer[], currency: Currency): number {
  return transfers
    .flatMap((t) => t.items)
    .filter((i) => i.kind === 'safe')
    .reduce((sum, i) => sum + convert(i.received, i.receiveCurrency, currency), 0);
}

/** Har bir oluvchiga (karta yoki telefon) jami qancha tushgani. */
export function receivedByCard(transfers: Transfer[], currency: Currency) {
  const totals = new Map<string, { item: Transfer['items'][number]; total: number }>();
  for (const item of transfers.flatMap((t) => t.items)) {
    if (item.kind === 'safe' || item.kind === 'self') continue;
    const key = `${item.cardLabel}|${item.relation ?? item.shareId}`;
    const entry = totals.get(key) ?? { item, total: 0 };
    entry.total += convert(item.received, item.receiveCurrency, currency);
    totals.set(key, entry);
  }
  return [...totals.entries()]
    .map(([key, value]) => ({ key, ...value }))
    .sort((a, b) => b.total - a.total);
}
