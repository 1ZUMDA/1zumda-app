import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Account, Card, Currency, Direction, ForeignCurrency, Goal, GoalIcon, Home, Payment, Relation, Share, Tax, Transfer, Tx } from '../domain/types';
import { isSplit, payCycle } from '../domain/analytics';
import { applyMove, cardDelta } from '../domain/goals';
import { payCost, settle } from '../domain/home';
import type { demoData } from '../domain/demo';
import type { Limits } from '../domain/recipient';
import { leavingAmount } from '../domain/wallet';
import { convert } from '../services/rates';

export type Language = 'uz' | 'ru' | 'en';

function deviceLanguage(): Language {
  const code = getLocales()[0].languageCode;
  return code === 'ru' || code === 'en' ? code : 'uz';
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Tanlangan karta balansini o'zgartiradi. */
function change(accounts: Account[], id: string | undefined, delta: number): Account[] {
  return accounts.map((a) => (a.id === id ? { ...a, balance: a.balance + delta } : a));
}
const payFrom = (s: { accounts: Account[]; payFromId: string }) =>
  (s.accounts.find((a) => a.id === s.payFromId) ?? s.accounts[0])?.id;

export const sendCurrency = (s: { direction: Direction; foreign: ForeignCurrency }): Currency =>
  s.direction === 'toUZ' ? s.foreign : 'UZS';
export const receiveCurrency = (s: { direction: Direction; foreign: ForeignCurrency }): Currency =>
  s.direction === 'toUZ' ? 'UZS' : s.foreign;

const initialShares = (): Share[] => [
  { id: 'family', kind: 'family', name: '', mode: 'percent', value: 4000, cardId: 'demo-family' },
  { id: 'parents', kind: 'parents', name: '', mode: 'percent', value: 2000, cardId: 'demo-parents' },
  { id: 'self', kind: 'self', name: '', mode: 'percent', value: 2500, cardId: null },
  { id: 'safe', kind: 'safe', name: '', mode: 'percent', value: 0, cardId: 'demo-safe' },
];

const initialCards = (): Card[] => [
  { id: 'demo-family', label: 'Demo 1', last4: '1111', network: 'Uzcard' },
  { id: 'demo-parents', label: 'Demo 2', last4: '2222', network: 'Humo' },
  { id: 'demo-safe', label: 'Demo 3', last4: '3333', network: 'Uzcard' },
];

const initial = () => ({
  onboarded: false,
  language: deviceLanguage(),
  direction: 'toUZ' as Direction,
  foreign: 'USD' as ForeignCurrency,
  payday: new Date().getDate(),
  cards: initialCards(),
  accounts: [] as Account[],
  payFromId: '',
  shares: initialShares(),
  transfers: [] as Transfer[],
  txs: [] as Tx[],
  /** Har bir qabul qiluvchi uchun oylik limit, yuborish valyutasida. */
  limits: {} as Limits,
  /** Oxirgi taqsimlangan oylik, yuborish valyutasida. */
  salary: 0,
  homes: [] as Home[],
  taxes: [] as Tax[],
  payments: [] as Payment[],
  goals: [] as Goal[],
});

type State = ReturnType<typeof initial> & {
  finishOnboarding(): void;
  setLanguage(language: Language): void;
  setPayday(payday: number): void;
  setSalary(salary: number): void;
  setRoute(direction: Direction, foreign: ForeignCurrency): void;
  addCard(card: Omit<Card, 'id'>): void;
  addAccount(account: Omit<Account, 'id'>): void;
  removeAccount(id: string): void;
  setBalance(id: string, balance: number): void;
  setPayFrom(id: string): void;
  removeCard(id: string): void;
  /** null: limitni olib tashlash. */
  setLimit(relation: Relation, limit: number | null): void;
  setShares(shares: Share[]): void;
  /** salary: taqsimlangan oylik daromad sifatida ham yoziladi. */
  addTransfer(transfer: Transfer, salary: boolean): void;
  addExpense(title: string, amount: number): void;
  removeTx(id: string): void;
  addHome(home: Omit<Home, 'id'>): void;
  removeHome(id: string): void;
  setTaxes(taxes: Tax[]): void;
  /** Kommunal yoki soliq to'lovi: qarz kamayadi, tanlangan kartadan yechiladi. */
  payDue(p: {
    kind: 'utility' | 'tax';
    id: string;
    amount: number;
    title: string;
    accountId?: string;
  }): void;
  addGoal(goal: {
    name: string;
    icon: GoalIcon;
    currency: Currency;
    target: number;
    deadline?: string;
  }): void;
  /** Omonatga qo'shish (musbat) yoki yechish (manfiy), tanlangan kartadan. */
  goalMove(p: { id: string; amount: number; accountId?: string }): void;
  /** Omonatni yopadi: yig'ilgan pul kartaga qaytadi. */
  removeGoal(id: string, accountId?: string): void;
  reset(): void;
  /** Hamma ma'lumotni namunaviy ma'lumot bilan almashtiradi. */
  loadDemo(data: ReturnType<typeof demoData>): void;
};

export const useStore = create<State>()(
  persist(
    (set) => ({
      ...initial(),
      finishOnboarding: () => set({ onboarded: true }),
      setLanguage: (language) => set({ language }),
      setPayday: (payday) => set({ payday }),
      setSalary: (salary) => set({ salary }),
      setRoute: (direction, foreign) =>
        set((s) => {
          // Qat'iy summalar yuborish valyutasida, valyuta o'zgarsa qayta hisoblanadi.
          const from = sendCurrency(s);
          const to = sendCurrency({ direction, foreign });
          return {
            direction,
            foreign,
            limits: Object.fromEntries(
              Object.entries(s.limits).map(([key, value]) => [key, convert(value, from, to)]),
            ) as Limits,
            salary: convert(s.salary, from, to),
            accounts: s.accounts.map((a) => ({ ...a, balance: convert(a.balance, from, to) })),
            shares: s.shares.map((share) =>
              share.mode === 'fixed' ? { ...share, value: convert(share.value, from, to) } : share,
            ),
          };
        }),
      addCard: (card) => set((s) => ({ cards: [...s.cards, { ...card, id: newId() }] })),
      addAccount: (account) =>
        set((s) => ({ accounts: [...s.accounts, { ...account, id: newId() }] })),
      removeAccount: (id) => set((s) => ({ accounts: s.accounts.filter((a) => a.id !== id) })),
      setBalance: (id, balance) =>
        set((s) => ({
          accounts: s.accounts.map((a) => (a.id === id ? { ...a, balance } : a)),
        })),
      setPayFrom: (payFromId) => set({ payFromId }),
      removeCard: (id) =>
        set((s) => ({
          cards: s.cards.filter((c) => c.id !== id),
          shares: s.shares.map((sh) => (sh.cardId === id ? { ...sh, cardId: null } : sh)),
        })),
      setLimit: (relation, limit) =>
        set((s) => {
          const limits = { ...s.limits };
          if (limit) limits[relation] = limit;
          else delete limits[relation];
          return { limits };
        }),
      setShares: (shares) => set({ shares }),
      addTransfer: (transfer, salary) =>
        set((s) => {
          const accounts = change(s.accounts, payFrom(s), -leavingAmount(transfer));
          if (!salary) return { transfers: [transfer, ...s.transfers], accounts };
          const full = transfer.total + (transfer.spent ?? 0) + (transfer.prepaid ?? 0);
          // Davrdagi takroriy taqsimot (masalan, mukofot) saqlangan oylikni o'zgartirmaydi.
          const { start } = payCycle(s.payday, new Date(transfer.date));
          const repeat = s.transfers.some((t) => new Date(t.date) >= start && isSplit(t));
          return {
            accounts,
            transfers: [transfer, ...s.transfers],
            salary: repeat ? s.salary : full,
            txs: [
              {
                id: newId(),
                date: transfer.date,
                type: 'income' as const,
                amount: full,
                currency: transfer.currency,
                title: '',
              },
              ...s.txs,
            ],
          };
        }),
      addExpense: (title, amount) =>
        set((s) => ({
          accounts: change(s.accounts, payFrom(s), -amount),
          txs: [
            {
              id: newId(),
              accountId: payFrom(s),
              date: new Date().toISOString(),
              type: 'expense',
              amount,
              currency: sendCurrency(s),
              title,
            },
            ...s.txs,
          ],
        })),
      addHome: (home) => set((s) => ({ homes: [...s.homes, { ...home, id: newId() }] })),
      removeHome: (id) => set((s) => ({ homes: s.homes.filter((h) => h.id !== id) })),
      setTaxes: (taxes) => set({ taxes }),
      payDue: ({ kind, id, amount, title, accountId }) =>
        set((s) => {
          const settled = settle(s.homes, s.taxes, kind, id, amount);
          if (settled.applied <= 0) return {};
          const currency = sendCurrency(s);
          const cost = payCost(settled.applied, currency);
          const date = new Date().toISOString();
          const account = accountId ?? payFrom(s);
          return {
            homes: settled.homes,
            taxes: settled.taxes,
            accounts: change(s.accounts, account, -cost.total),
            payments: [
              {
                id: newId(),
                date,
                kind,
                targetId: id,
                title,
                amount: settled.applied,
                charged: cost.total,
                currency,
              },
              ...s.payments,
            ],
            txs: [
              {
                id: newId(),
                accountId: account,
                date,
                type: 'expense' as const,
                amount: cost.total,
                currency,
                title,
                bill: true,
              },
              ...s.txs,
            ],
          };
        }),
      addGoal: (goal) =>
        set((s) => ({
          goals: [...s.goals, { ...goal, id: newId(), saved: 0, entries: [] }],
        })),
      goalMove: ({ id, amount, accountId }) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === id);
          if (!goal) return {};
          const account = accountId ?? payFrom(s);
          const moved = applyMove(goal, amount, {
            id: newId(),
            date: new Date().toISOString(),
            accountId: account,
          });
          if (moved.applied === 0) return {};
          return {
            goals: s.goals.map((g) => (g.id === id ? moved.goal : g)),
            accounts: change(s.accounts, account, cardDelta(moved.applied, goal.currency, sendCurrency(s))),
          };
        }),
      removeGoal: (id, accountId) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === id);
          if (!goal) return {};
          return {
            goals: s.goals.filter((g) => g.id !== id),
            accounts: change(
              s.accounts,
              accountId ?? payFrom(s),
              cardDelta(-goal.saved, goal.currency, sendCurrency(s)),
            ),
          };
        }),
      removeTx: (id) =>
        set((s) => {
          const tx = s.txs.find((t) => t.id === id);
          const back =
            tx?.type === 'expense' ? convert(tx.amount, tx.currency, sendCurrency(s)) : 0;
          return {
            txs: s.txs.filter((t) => t.id !== id),
            accounts: change(s.accounts, tx?.accountId, back),
          };
        }),
      loadDemo: (data) => set((s) => ({ ...initial(), language: s.language, onboarded: true, ...data })),
      reset: () => set((s) => ({ ...initial(), language: s.language, onboarded: s.onboarded })),
    }),
    {
      name: 'taqsim',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      // Yangi maydonlar boshlang'ich qiymatdan to'ldiriladi.
      migrate: (persisted) => persisted as State,
    },
  ),
);
