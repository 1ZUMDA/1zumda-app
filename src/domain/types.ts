export type Currency = 'UZS' | 'RUB' | 'USD' | 'EUR' | 'KRW' | 'KZT' | 'TRY' | 'AED';
export type ForeignCurrency = Exclude<Currency, 'UZS'>;
export type Direction = 'toUZ' | 'fromUZ';

export type CardNetwork = 'Uzcard' | 'Humo' | 'Visa' | 'Mastercard' | 'Mir';

/** Pul kimga ketayotgani. Yuborish paytida tanlanadi, kartaga bog'lanmaydi. */
export type Relation = 'family' | 'father' | 'mother' | 'parents' | 'child' | 'relative' | 'other';

/** Faqat oxirgi 4 raqam saqlanadi, to'liq karta raqami hech qachon saqlanmaydi. */
export interface Card {
  id: string;
  label: string;
  last4: string;
  network: CardNetwork;
}

/** O'z kartam: pul shundan chiqadi. Balans yuborish valyutasida. */
export interface Account extends Card {
  balance: number;
}

/** "self" o'tkazilmaydi, "safe" qoldiqni oladi. */
export type ShareKind = 'family' | 'parents' | 'other' | 'self' | 'safe';
export type ShareMode = 'percent' | 'fixed';

export interface Share {
  id: string;
  kind: ShareKind;
  /** Limit hisobi uchun: bu ulush aniq kimga ketadi. */
  to?: Relation;
  /** Bo'sh bo'lsa, tur nomi tarjimadan olinadi. */
  name: string;
  mode: ShareMode;
  /** percent: bazis punkt (50% = 5000). fixed: yuborish valyutasida minimal birlik. */
  value: number;
  cardId: string | null;
}

export interface TransferItem {
  shareId: string;
  kind: ShareKind;
  name: string;
  cardLabel: string;
  /** Faqat bitta odamga yuborilganda. */
  relation?: Relation;
  /** Taqsimotda: shablonda tanlangan "kimga". */
  to?: Relation;
  amount: number;
  fee: number;
  received: number;
  receiveCurrency: Currency;
}

export interface Transfer {
  id: string;
  date: string;
  currency: Currency;
  total: number;
  items: TransferItem[];
  /** Taqsimotda: o'z ulushidan oldin ishlatilgan qism (xarajat va ortiqcha o'tkazma). */
  spent?: number;
  /** Taqsimotda: oldin bittalab yuborilgani uchun ulushlardan ayirilgan qism. */
  prepaid?: number;
  /** Taqsimotda: oldin bittalab yuborilib, ulushga sig'magan qism. */
  extra?: number;
}

export type TxType = 'income' | 'expense';

export interface Tx {
  id: string;
  date: string;
  type: TxType;
  amount: number;
  currency: Currency;
  title: string;
  /** Xarajat qaysi o'z kartamdan qilingan. */
  accountId?: string;
}
