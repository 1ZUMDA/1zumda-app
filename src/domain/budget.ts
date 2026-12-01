import { convert } from '../services/rates';
import { allocate, type Allocated, type AllocationError } from './allocation';
import { isSplit, payCycle } from './analytics';
import type { Currency, Share, ShareKind, Transfer, Tx } from './types';

export type Prepaid = Partial<Record<ShareKind, number>>;

export type Plan =
  | {
      ok: true;
      parts: Allocated[];
      /** O'z ulushidan ishlatilgan qism. */
      covered: number;
      /** O'z ulushidan oshgan qism. */
      over: number;
      /** Oldin yuborilgani uchun boshqa ulushlardan ayirilgan qism. */
      prepaid: number;
      /** Oldin yuborilib, ulushga sig'magan qism: o'z hisobidan. */
      extra: number;
      /** Puli yetmay qoladigan ulushlar. */
      short: { share: Share; missing: number }[];
    }
  | { ok: false; error: AllocationError };

/**
 * Shu davrda bittalab yuborilgan pul o'sha turdagi ulushdan ayiriladi. Xarajat va
 * ulushga sig'magan o'tkazma o'z ulushidan olinadi: boshqalarning summasi kamaymaydi.
 * Oshib ketsa, qo'lda qolgan pul shablon tartibida qoplanib, kimga yetmasligi qaytadi.
 */
export function planAfterSpending(
  salary: number,
  shares: Share[],
  spent: number,
  sentEarlier: Prepaid = {},
): Plan {
  const base = allocate(salary, shares);
  if (!base.ok) return base;

  const unused: Prepaid = { ...sentEarlier };
  let prepaid = 0;
  const reduced = base.parts.map(({ share, amount }) => {
    if (share.kind === 'self') return { share, amount };
    const used = Math.min(amount, unused[share.kind] ?? 0);
    unused[share.kind] = (unused[share.kind] ?? 0) - used;
    prepaid += used;
    return { share, amount: amount - used };
  });
  const extra = Object.values(unused).reduce((sum, v) => sum + v, 0);

  const own = spent + extra;
  let left = own;
  const parts = reduced.map(({ share, amount }) => {
    if (share.kind !== 'self') return { share, amount };
    const taken = Math.min(amount, left);
    left -= taken;
    return { share, amount: amount - taken };
  });

  let money = Math.max(0, salary - own - prepaid);
  const short = reduced
    .filter((p) => p.share.kind !== 'self')
    .flatMap(({ share, amount }) => {
      const paid = Math.min(amount, money);
      money -= paid;
      return paid < amount ? [{ share, missing: amount - paid }] : [];
    });

  return { ok: true, parts, covered: own - left, over: left, prepaid, extra, short };
}

/**
 * Shu oylik davrida taqsimlanganmi. Taqsimlanmagan bo'lsa, davr boshidan beri qilingan
 * xarajat va bittalab yuborilgan pul. Taqsimlangan bo'lsa ular allaqachon hisobda.
 */
export function cycleState(
  txs: Tx[],
  transfers: Transfer[],
  base: Currency,
  payday: number,
  now: Date,
) {
  const { start } = payCycle(payday, now);
  const cycle = transfers.filter((t) => new Date(t.date) >= start);
  const split = cycle.find(isSplit);
  const prepaid: Prepaid = {};
  if (split) return { split, spent: 0, prepaid };

  for (const transfer of cycle) {
    for (const item of transfer.items) {
      prepaid[item.kind] =
        (prepaid[item.kind] ?? 0) + convert(item.amount, transfer.currency, base);
    }
  }
  const spent = txs
    .filter((t) => t.type === 'expense' && new Date(t.date) >= start)
    .reduce((sum, t) => sum + convert(t.amount, t.currency, base), 0);
  return { split: undefined, spent, prepaid };
}
