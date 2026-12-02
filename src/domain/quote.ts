import { convertWithMargin, FEE_BASIS_POINTS, marginOf } from '../services/rates';
import type { Allocated } from './allocation';
import type { Card, Currency, Relation, ShareKind, TransferItem } from './types';

/** Komissiya 0%. Valyuta almashganda kurs marjasi ayiriladi. "self" o'tkazilmaydi. */
export function quote(
  parts: Allocated[],
  from: Currency,
  to: Currency,
  cards: Card[],
): TransferItem[] {
  return parts
    .filter((p) => p.amount > 0)
    .map(({ share, amount }) => {
      const stays = share.kind === 'self';
      const fee = stays ? 0 : Math.ceil((amount * FEE_BASIS_POINTS) / 10000);
      const receiveCurrency = stays ? from : to;
      const card = cards.find((c) => c.id === share.cardId);
      return {
        shareId: share.id,
        ...(share.to ? { to: share.to } : {}),
        kind: share.kind,
        name: share.name,
        cardLabel: card ? `${card.label} •••• ${card.last4}` : '',
        amount,
        fee,
        margin: stays ? 0 : marginOf(amount, from, receiveCurrency),
        received: convertWithMargin(amount - fee, from, receiveCurrency),
        receiveCurrency,
      };
    });
}

/** Pul o'tkaziladigan, lekin kartasi tanlanmagan ulushlar. */
export function missingCards(items: TransferItem[]): TransferItem[] {
  return items.filter((i) => i.kind !== 'self' && !i.cardLabel);
}

export const RELATION_KIND: Record<Relation, ShareKind> = {
  family: 'family',
  father: 'parents',
  mother: 'parents',
  parents: 'parents',
  child: 'family',
  relative: 'other',
  other: 'other',
};

/** Bitta qabul qiluvchiga yuborish. Summa 0 bo'lsa null. */
export function quoteSingle(
  relation: Relation,
  destination: string,
  amount: number,
  from: Currency,
  to: Currency,
): TransferItem | null {
  const share = {
    id: relation,
    kind: RELATION_KIND[relation],
    name: '',
    mode: 'fixed' as const,
    value: amount,
    cardId: null,
  };
  const [item] = quote([{ share, amount }], from, to, []);
  return item ? { ...item, relation, cardLabel: destination } : null;
}
