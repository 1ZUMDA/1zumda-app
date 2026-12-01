import { convert } from '../services/rates';
import { payCycle } from './analytics';
import type { Currency, Relation, ShareKind, Transfer, TransferItem } from './types';

export type Limits = Partial<Record<Relation, number>>;

/** Karta raqami 16–19 xonali. To'liq raqam saqlanmaydi, faqat oxirgi 4 tasi. */
export function maskCard(input: string): string | null {
  const digits = input.replace(/[\s-]/g, '');
  return /^\d{16,19}$/.test(digits) ? `•••• ${digits.slice(-4)}` : null;
}

/** 9 xonali raqam O'zbekiston raqami deb olinadi. */
export function maskPhone(input: string): string | null {
  let digits = input.replace(/[\s()+-]/g, '');
  if (!/^\d{9,15}$/.test(digits)) return null;
  if (digits.length === 9) digits = `998${digits}`;
  return `+${digits.slice(0, 3)} ••• ${digits.slice(-4, -2)} ${digits.slice(-2)}`;
}

const KIND_RELATION: Partial<Record<ShareKind, Relation>> = {
  family: 'family',
  parents: 'parents',
  other: 'other',
};

/** Guruh limiti a'zolariga yuborilganlarni ham hisoblaydi. */
const GROUPS: Partial<Record<Relation, Relation[]>> = {
  parents: ['parents', 'father', 'mother'],
  family: ['family', 'child'],
};

export function groupTotal(totals: Limits, relation: Relation): number {
  return (GROUPS[relation] ?? [relation]).reduce((sum, r) => sum + (totals[r] ?? 0), 0);
}

/** Seyf va "o'zim uchun" hech kimga yuborilgan hisoblanmaydi. */
export function relationOf(
  item: Pick<TransferItem, 'kind' | 'relation' | 'to'>,
): Relation | undefined {
  if (item.kind === 'safe' || item.kind === 'self') return undefined;
  return item.relation ?? item.to ?? KIND_RELATION[item.kind];
}

function addItems(totals: Limits, items: TransferItem[], from: Currency, base: Currency) {
  for (const item of items) {
    const relation = relationOf(item);
    if (relation) totals[relation] = (totals[relation] ?? 0) + convert(item.amount, from, base);
  }
  return totals;
}

/** Shu oylik davrida kimga qancha yuborilgan. */
export function sentByRelation(
  transfers: Transfer[],
  base: Currency,
  payday: number,
  now: Date,
): Limits {
  const { start, next } = payCycle(payday, now);
  return transfers
    .filter((t) => new Date(t.date) >= start && new Date(t.date) < next)
    .reduce<Limits>((totals, t) => addItems(totals, t.items, t.currency, base), {});
}

/** Yangi o'tkazma bilan davr limitidan oshadigan qabul qiluvchilar. */
export function overLimits(
  items: TransferItem[],
  transfers: Transfer[],
  limits: Limits,
  base: Currency,
  payday: number,
  now: Date,
) {
  const sent = sentByRelation(transfers, base, payday, now);
  const adding = addItems({}, items, base, base);
  return (Object.keys(limits) as Relation[]).flatMap((relation) => {
    const limit = limits[relation]!;
    const added = groupTotal(adding, relation);
    const over = groupTotal(sent, relation) + added - limit;
    return added > 0 && over > 0 ? [{ relation, over, limit }] : [];
  });
}
