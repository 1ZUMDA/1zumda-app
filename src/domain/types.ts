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
  /** Kurs marjasi, yuborish valyutasida. Eski yozuvlarda yo'q. */
  margin?: number;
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
  /** Kommunal yoki soliq to'lovi: tarixdan o'chirib bo'lmaydi. */
  bill?: boolean;
}

export type UtilityKind = 'electricity' | 'gas' | 'water' | 'trash' | 'heating' | 'internet';
export type TaxKind = 'land' | 'property' | 'vehicle' | 'income';

/** To'lanishi kerak summa (so'mda, minimal birlikda) va oxirgi muddat. */
export interface Dues {
  due: number;
  dueDate: string;
}

export interface Utility extends Dues {
  id: string;
  kind: UtilityKind;
  /** Litsevoy hisob raqami. */
  account: string;
}

export interface Home {
  id: string;
  name: string;
  address: string;
  utilities: Utility[];
}

export interface Tax extends Dues {
  id: string;
  kind: TaxKind;
  period: string;
}

export interface Payment {
  id: string;
  date: string;
  kind: 'utility' | 'tax';
  targetId: string;
  /** Nomi to'lov paytidagi tilda saqlanadi. */
  title: string;
  /** So'mda. */
  amount: number;
  /** Yuborish valyutasida, xizmat haqi bilan. */
  charged: number;
  currency: Currency;
}

export type GoalIcon = 'car' | 'home' | 'airplane' | 'school' | 'gift' | 'phone' | 'wallet';

export interface GoalEntry {
  id: string;
  date: string;
  /** Maqsad valyutasida: musbat qo'shilgan, manfiy yechilgan. */
  amount: number;
  accountId?: string;
}

/** Maqsadli omonat (masalan, mashinaga 5000 USD). */
export interface Goal {
  id: string;
  name: string;
  icon: GoalIcon;
  currency: Currency;
  target: number;
  saved: number;
  /** Ixtiyoriy muddat. */
  deadline?: string;
  entries: GoalEntry[];
}
