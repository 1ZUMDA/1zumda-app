import { convert } from '../services/rates';
import { dailyLimit, payCycle, periodSummary } from './analytics';
import { goalProgress, monthlyNeed } from './goals';
import { allDues, dueTotals } from './home';
import { MINOR } from './money';
import type { Limits } from './recipient';
import type { Account, Currency, Goal, Home, Tax, Transfer, Tx } from './types';
import { onHand, safeTotal } from './wallet';

export interface AdvisorInput {
  currency: Currency;
  payday: number;
  salary: number;
  accounts: Account[];
  txs: Tx[];
  transfers: Transfer[];
  homes: Home[];
  taxes: Tax[];
  goals: Goal[];
  limits: Limits;
}

const major = (minor: number) => Math.round(minor / MINOR);

/**
 * Maslahatchiga yuboriladigan qisqa hisobot. Faqat jamlangan raqamlar:
 * karta raqami, telefon, ism yoki litsevoy hisob chiqmaydi.
 * Summalar asosiy birlikda (so'm, dollar), minimal birlikda emas.
 */
export function advisorContext(input: AdvisorInput, now: Date) {
  const { currency, payday, txs, transfers, goals } = input;
  const cycle = payCycle(payday, now);
  const summary = periodSummary(txs, transfers, currency, payday, now, goals);
  const limit = dailyLimit(txs, transfers, currency, payday, now);
  const hand = onHand(input.salary, txs, transfers, currency, payday, now);
  const dues = allDues(input.homes, input.taxes, now);
  const totals = dueTotals(dues);
  const start = cycle.start;

  return {
    currency,
    daysUntilPayday: cycle.daysLeft,
    monthlySalary: major(input.salary),
    cardsTotal: major(input.accounts.reduce((s, a) => s + a.balance, 0)),
    moneyLeftThisCycle: hand === null ? null : major(hand),
    canSpendToday: limit ? major(limit.today) : null,
    thisCycle: {
      income: major(summary.income),
      expenses: major(summary.expense),
      previousCycleExpenses: major(summary.prevExpense),
      averageDailyExpense: major(summary.dailyAverage),
      sentToRelatives: major(summary.sent),
      savedToSafeAndGoals: major(summary.saved),
    },
    safeTotal: major(safeTotal(transfers, currency)),
    recentExpenses: txs
      .filter((t) => t.type === 'expense' && !t.bill && new Date(t.date) >= start)
      .slice(0, 12)
      .map((t) => ({ title: t.title.slice(0, 40), amount: major(convert(t.amount, t.currency, currency)) })),
    billsUZS: {
      totalDue: major(totals.total),
      overdue: major(totals.overdue),
      items: dues.slice(0, 10).map((d) => ({
        type: d.type,
        amount: major(d.due),
        daysLeft: d.days,
        status: d.status,
      })),
    },
    goals: goals.map((g) => ({
      name: g.name.slice(0, 40),
      currency: g.currency,
      saved: major(g.saved),
      target: major(g.target),
      percent: goalProgress(g).pct,
      monthlyNeed: (() => {
        const need = monthlyNeed(g, now);
        return need === null ? null : major(need);
      })(),
    })),
    monthlyLimitsPerRecipient: Object.fromEntries(
      Object.entries(input.limits).map(([k, v]) => [k, major(v as number)]),
    ),
  };
}

export type AdvisorContext = ReturnType<typeof advisorContext>;
