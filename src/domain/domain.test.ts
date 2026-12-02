import { advisorContext } from './advisor';
import { allocate } from './allocation';
import { cycleState, planAfterSpending } from './budget';
import { demoData } from './demo';
import { applyMove, cardDelta, convertUp, goalProgress, monthlyNeed, monthsLeft, savedInPeriod } from './goals';
import { allDues, dueStatus, dueTotals, mockDue, payCost, settle } from './home';
import { dailyLimit, payCycle, periodSummary } from './analytics';
import { parseAmount, formatNumber } from './money';
import { missingCards, quote, quoteSingle } from './quote';
import { leavingAmount, onHand, receivedByCard, safeTotal } from './wallet';
import { maskCard, maskPhone, overLimits, sentByRelation } from './recipient';
import type { Share, ShareKind, ShareMode, Transfer, Tx } from './types';

const share = (kind: ShareKind, value = 0, mode: ShareMode = 'percent'): Share => ({
  id: kind,
  kind,
  name: '',
  mode,
  value,
  cardId: null,
});

const amounts = (total: number, shares: Share[]) => {
  const result = allocate(total, shares);
  return result.ok ? result.parts.map((p) => p.amount) : result.error;
};

describe('allocate', () => {
  it('gives the rounding remainder to the safe so the sum is exact', () => {
    const result = amounts(100001, [share('family', 3333), share('parents', 3333), share('safe')]);
    expect(result).toEqual([33330, 33330, 33341]);
  });

  it('mixes fixed and percent shares', () => {
    expect(amounts(1000, [share('family', 5000), share('self', 300, 'fixed'), share('safe')])).toEqual(
      [500, 300, 200],
    );
  });

  it('rejects invalid input', () => {
    expect(amounts(0, [share('safe')])).toBe('amount');
    expect(amounts(100, [share('family', 200, 'fixed'), share('safe')])).toBe('over');
    expect(amounts(100, [share('family', 6000), share('self', 5000), share('safe')])).toBe(
      'percentOver',
    );
    expect(amounts(100, [share('family', 5000)])).toBe('noSafe');
  });
});

describe('quote', () => {
  it('has 0% commission and 0% rate margin, and flags shares without a card', () => {
    const result = allocate(100000, [share('family', 5000), share('self', 5000), share('safe')]);
    if (!result.ok) throw new Error(result.error);
    const items = quote(result.parts, 'USD', 'UZS', []);
    expect(items.map((i) => [i.kind, i.fee, i.margin, i.received, i.receiveCurrency])).toEqual([
      // 500.00 USD x 12 000 so'm = 6 000 000 so'm (minimal birlikda x100)
      ['family', 0, 0, 600000000, 'UZS'],
      ['self', 0, 0, 50000, 'USD'],
    ]);
    expect(missingCards(items).map((i) => i.kind)).toEqual(['family']);
  });
});

describe('quoteSingle', () => {
  it('quotes one recipient at the market rate: no fee, no margin', () => {
    expect(quoteSingle('father', '•••• 1111', 100000, 'RUB', 'UZS')).toMatchObject({
      kind: 'parents',
      relation: 'father',
      fee: 0,
      margin: 0,
      received: 15000000,
      cardLabel: '•••• 1111',
    });
    expect(quoteSingle('father', '', 0, 'RUB', 'UZS')).toBeNull();
  });
});

describe('recipient', () => {
  it('validates and masks card and phone numbers', () => {
    expect(maskCard('8600 1234 5678 9012')).toBe('•••• 9012');
    expect(maskCard('8600 1234')).toBeNull();
    expect(maskCard('8600abcd56789012')).toBeNull();
    expect(maskPhone('+998 90 123-45-67')).toBe('+998 ••• 45 67');
    expect(maskPhone('90 123 45 67')).toBe('+998 ••• 45 67');
    expect(maskPhone('+7 999 123 45 67')).toBe('+799 ••• 45 67');
    expect(maskPhone('12345')).toBeNull();
  });

  it('warns only when this month total passes the limit', () => {
    const now = new Date(2026, 0, 10);
    const past = [transfer(new Date(2026, 0, 5)), transfer(new Date(2025, 11, 5))];
    // transfer(): family 500 (shu oyda bittasi).
    expect(sentByRelation(past, 'USD', 1, now)).toEqual({ family: 500 });
    const item = quoteSingle('family', '', 300, 'USD', 'UZS')!;
    expect(overLimits([item], past, { family: 800 }, 'USD', 1, now)).toEqual([]);
    expect(overLimits([item], past, { family: 700 }, 'USD', 1, now)).toEqual([
      { relation: 'family', over: 100, limit: 700 },
    ]);
    expect(overLimits([item], past, {}, 'USD', 1, now)).toEqual([]);
  });
});

describe('money', () => {
  it('parses and formats', () => {
    expect(parseAmount('1 000,50')).toBe(100050);
    expect(parseAmount('-5')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('')).toBeNull();
    expect(formatNumber(123456750)).toBe('1 234 567.50');
  });
});

const tx = (date: Date, amount: number, type: Tx['type'] = 'expense'): Tx => ({
  id: String(Math.random()),
  date: date.toISOString(),
  type,
  amount,
  currency: 'USD',
  title: '',
});

const transfer = (date: Date): Transfer => ({
  id: 't',
  date: date.toISOString(),
  currency: 'USD',
  total: 1000,
  items: (['family', 'self', 'safe'] as const).map((kind, i) => ({
    shareId: kind,
    kind,
    name: '',
    cardLabel: '',
    amount: [500, 300, 200][i],
    fee: 0,
    received: 0,
    receiveCurrency: 'USD' as const,
  })),
});

describe('analytics', () => {
  it('handles empty data on the first day of a month', () => {
    const summary = periodSummary([], [], 'USD', 1, new Date(2026, 0, 1));
    expect(summary).toMatchObject({ income: 0, expense: 0, dailyAverage: 0, prevExpense: 0 });
  });

  it('keeps transfers and savings out of expenses', () => {
    const now = new Date(2026, 0, 10, 12);
    const summary = periodSummary(
      [tx(new Date(2026, 0, 2), 1000), tx(new Date(2025, 11, 20), 700)],
      [transfer(new Date(2026, 0, 5))],
      'USD',
      1,
      now,
    );
    expect(summary).toMatchObject({
      expense: 1000,
      dailyAverage: 100,
      prevExpense: 700,
      sent: 500,
      saved: 200,
    });
  });

  it('finds the pay cycle, including short months', () => {
    const cycle = payCycle(31, new Date(2026, 1, 10));
    expect(cycle.start).toEqual(new Date(2026, 0, 31));
    expect(cycle.next).toEqual(new Date(2026, 1, 28));
    expect(cycle.daysLeft).toBe(18);
  });

  it('computes the daily limit from the self share', () => {
    const now = new Date(2026, 0, 22, 12);
    const transfers = [transfer(new Date(2026, 0, 5))];
    const txs = [tx(new Date(2026, 0, 10), 160), tx(new Date(2026, 0, 22, 9), 4)];
    expect(dailyLimit(txs, transfers, 'USD', 5, now)).toEqual({
      remaining: 136,
      today: 6,
      daysLeft: 14,
    });
    expect(dailyLimit(txs, [], 'USD', 5, now)).toBeNull();
  });
});

describe('budget after spending', () => {
  const shares = [share('family', 4000), share('parents', 200, 'fixed'), share('self', 2000), share('safe')];
  const run = (spent: number) => {
    const plan = planAfterSpending(1000, shares, spent);
    if (!plan.ok) throw new Error(plan.error);
    return {
      amounts: plan.parts.map((p) => p.amount),
      covered: plan.covered,
      over: plan.over,
      short: plan.short.map((s) => [s.share.kind, s.missing]),
    };
  };

  it('takes spending from the own share only', () => {
    expect(run(150)).toEqual({ amounts: [400, 200, 50, 200], covered: 150, over: 0, short: [] });
  });

  it('never reduces what goes to others, but says who will be short', () => {
    expect(run(500)).toEqual({
      amounts: [400, 200, 0, 200],
      covered: 200,
      over: 300,
      short: [
        ['parents', 100],
        ['safe', 200],
      ],
    });
    expect(run(1500).short).toEqual([
      ['family', 400],
      ['parents', 200],
      ['safe', 200],
    ]);
  });

  it('counts only spending not yet covered by a split', () => {
    const now = new Date(2026, 0, 22, 12);
    const txs = [tx(new Date(2026, 0, 10), 160), tx(new Date(2026, 0, 2), 50)];
    expect(cycleState(txs, [], 'USD', 5, now).spent).toBe(160);
    expect(cycleState(txs, [transfer(new Date(2026, 0, 6))], 'USD', 5, now).split).toBeDefined();
  });
});

// Audit paytida topilgan xatolar.
describe('regressions', () => {
  const shares = [share('family', 4000), share('parents', 2000), share('self', 2500), share('safe')];
  const now = new Date(2026, 0, 20, 12);
  const toFather = (date: Date, amount: number): Transfer => ({
    id: 's',
    date: date.toISOString(),
    currency: 'USD',
    total: amount,
    items: [quoteSingle('father', '', amount, 'USD', 'UZS')!],
  });
  const splitOf = (date: Date, list: Share[], salary: number, earlier: Transfer[] = []) => {
    const state = cycleState([], earlier, 'USD', 5, now);
    const plan = planAfterSpending(salary, list, state.spent, state.prepaid);
    if (!plan.ok) throw new Error(plan.error);
    const items = quote(plan.parts, 'USD', 'UZS', []);
    return {
      id: 'p',
      date: date.toISOString(),
      currency: 'USD' as const,
      items,
      total: items.reduce((sum, i) => sum + i.amount, 0),
      spent: plan.covered,
      prepaid: plan.prepaid,
      extra: plan.extra,
    };
  };

  it('takes an earlier single send out of that person\'s share', () => {
    const t = splitOf(now, shares, 1000, [toFather(new Date(2026, 0, 8), 150)]);
    expect(t.items.map((i) => i.amount)).toEqual([400, 50, 250, 150]);
    expect(t.total + t.spent + t.prepaid).toBe(1000);
  });

  it('takes what does not fit the share from the own share', () => {
    const earlier = [toFather(new Date(2026, 0, 8), 300)];
    const t = splitOf(new Date(2026, 0, 10), shares, 1000, earlier);
    expect(t).toMatchObject({ prepaid: 200, extra: 100, spent: 100 });
    expect(t.items.map((i) => i.amount)).toEqual([400, 150, 150]);
    expect(dailyLimit([], [t, ...earlier], 'USD', 5, now)?.remaining).toBe(150);
  });

  it('lowers the daily limit when money is sent after the split', () => {
    const t = splitOf(new Date(2026, 0, 10), shares, 1000);
    const after = toFather(new Date(2026, 0, 12), 100);
    expect(dailyLimit([], [after, t], 'USD', 5, now)?.remaining).toBe(150);
  });

  it('knows the salary was split even with a 0% own share', () => {
    const t = splitOf(new Date(2026, 0, 10), [share('family', 5000), share('safe')], 1000);
    expect(dailyLimit([], [t], 'USD', 5, now)).toMatchObject({ remaining: 0, today: 0 });
  });

  it('checks a father limit when the template share points to father', () => {
    const list = [{ ...share('parents', 2000), to: 'father' as const }, share('safe')];
    const t = splitOf(now, list, 1000);
    expect(overLimits(t.items, [], { father: 100 }, 'USD', 5, now)).toMatchObject([{ over: 100 }]);
    expect(overLimits(t.items, [], { parents: 100 }, 'USD', 5, now)).toMatchObject([{ over: 100 }]);
  });

  it('uses the pay period, not the calendar month', () => {
    const dec = splitOf(new Date(2025, 11, 25), shares, 1000);
    const jan5 = new Date(2026, 0, 5, 12);
    expect(periodSummary([], [dec], 'USD', 25, jan5).sent).toBe(600);
    expect(sentByRelation([dec], 'USD', 25, jan5)).toEqual({ family: 400, parents: 200 });
  });
});

describe('wallet', () => {
  const now = new Date(2026, 0, 20, 12);
  const split = transfer(new Date(2026, 0, 10)); // family 500, self 300, safe 200
  const received = { ...split, items: split.items.map((i) => ({ ...i, received: i.amount })) };

  it('takes only what is actually sent from the card', () => {
    expect(leavingAmount(split)).toBe(700);
  });

  it('shows money left before and after the split', () => {
    const txs = [tx(new Date(2026, 0, 8), 100)];
    expect(onHand(1000, txs, [], 'USD', 5, now)).toBe(900);
    expect(onHand(0, txs, [], 'USD', 5, now)).toBeNull();
    expect(onHand(1000, [tx(new Date(2026, 0, 12), 100)], [split], 'USD', 5, now)).toBe(200);
  });

  it('adds up the safe and each recipient', () => {
    expect(safeTotal([received, received], 'USD')).toBe(400);
    expect(receivedByCard([received, received], 'USD')).toMatchObject([{ total: 1000 }]);
  });
});

describe('demo data', () => {
  // Oy boshi, oy oxiri va ertalab: namuna har qanday kunda bir xil ko'rinishi kerak.
  it.each([new Date(2026, 11, 1, 16), new Date(2026, 2, 31, 7), new Date(2026, 0, 12, 23)])(
    'tells a consistent story on %s',
    (now) => {
      const d = demoData(now, (key) => key);
      const limit = dailyLimit(d.txs, d.transfers, 'RUB', d.payday, now)!;
      expect(limit.remaining).toBe(1030000);
      expect(limit.today).toBeGreaterThan(0);
      expect(onHand(d.salary, d.txs, d.transfers, 'RUB', d.payday, now)).toBe(1030000);
      expect(sentByRelation(d.transfers, 'RUB', d.payday, now).mother).toBe(300000);
      const summary = periodSummary(d.txs, d.transfers, 'RUB', d.payday, now);
      expect(summary.income).toBe(10000000);
      expect(summary.prevExpense).toBeGreaterThan(0);
    },
  );
});

describe('home dues', () => {
  const now = new Date(2026, 5, 15, 10);
  const at = (offset: number) => new Date(2026, 5, 15 + offset, 12).toISOString();

  it('sets the status from the due date', () => {
    expect(dueStatus({ due: 0, dueDate: at(-30) }, now)).toBe('paid');
    expect(dueStatus({ due: 1, dueDate: at(-1) }, now)).toBe('overdue');
    expect(dueStatus({ due: 1, dueDate: at(0) }, now)).toBe('soon');
    expect(dueStatus({ due: 1, dueDate: at(10) }, now)).toBe('soon');
    expect(dueStatus({ due: 1, dueDate: at(11) }, now)).toBe('ok');
  });

  it('makes the same demo debt for the same account', () => {
    const a = mockDue('gas', '1234567', now);
    expect(mockDue('gas', '1234567', now)).toEqual(a);
    expect(a.due % 100).toBe(0);
  });

  it('charges the card in its own currency, rounded up, at the market rate with no fee', () => {
    // 245 000 so'm / 12 000 = 20.416 USD -> 20.42 USD, komissiya 1% = 0.21
    // 245 000 so'm = 20.42 USD (bozor kursi, marja yo'q)
    expect(payCost(24500000, 'USD')).toEqual({ market: 2042, base: 2042, margin: 0, fee: 0, total: 2042 });
    expect(payCost(24500000, 'UZS')).toEqual({ market: 24500000, base: 24500000, margin: 0, fee: 0, total: 24500000 });
  });

  it('settles a payment and never pays more than is due', () => {
    const homes = [
      { id: 'h', name: '', address: '', utilities: [{ id: 'u', kind: 'gas' as const, account: '1', due: 500, dueDate: at(1) }] },
    ];
    const taxes = [{ id: 't', kind: 'land' as const, period: '2026', due: 300, dueDate: at(-3) }];
    expect(settle(homes, taxes, 'utility', 'u', 200)).toMatchObject({ applied: 200 });
    expect(settle(homes, taxes, 'utility', 'u', 200).homes[0].utilities[0].due).toBe(300);
    expect(settle(homes, taxes, 'tax', 't', 999)).toMatchObject({ applied: 300 });
    expect(settle(homes, taxes, 'tax', 't', 999).taxes[0].due).toBe(0);
  });

  it('lists overdue first and totals them', () => {
    const homes = [
      { id: 'h', name: 'Uy', address: '', utilities: [{ id: 'u', kind: 'gas' as const, account: '1', due: 500, dueDate: at(3) }] },
    ];
    const taxes = [
      { id: 't', kind: 'land' as const, period: '2026', due: 300, dueDate: at(-3) },
      { id: 'p', kind: 'property' as const, period: '2026', due: 0, dueDate: at(-9) },
    ];
    const items = allDues(homes, taxes, now);
    expect(items.map((i) => i.id)).toEqual(['t', 'u']);
    expect(dueTotals(items)).toEqual({ total: 800, overdue: 300, overdueTax: 300, soonCount: 1 });
  });
});

describe('savings goals', () => {
  const now = new Date(2026, 5, 15, 10);
  const goal = (over: Partial<import('./types').Goal> = {}): import('./types').Goal => ({
    id: 'g',
    name: 'Mashina',
    icon: 'car',
    currency: 'USD',
    target: 500000,
    saved: 125000,
    entries: [],
    ...over,
  });

  it('computes progress and caps it at 100%', () => {
    expect(goalProgress(goal())).toEqual({ pct: 25, remaining: 375000, done: false });
    expect(goalProgress(goal({ saved: 600000 }))).toEqual({ pct: 100, remaining: 0, done: true });
  });

  it('works out the monthly amount to reach a deadline', () => {
    const deadline = new Date(2027, 5, 15, 12).toISOString(); // 12 oy
    expect(monthsLeft(deadline, now)).toBe(12);
    expect(monthlyNeed(goal({ deadline }), now)).toBe(31250);
    expect(monthlyNeed(goal(), now)).toBeNull();
    expect(monthlyNeed(goal({ deadline: new Date(2026, 0, 1).toISOString() }), now)).toBeNull();
    expect(monthlyNeed(goal({ saved: 500000, deadline }), now)).toBeNull();
  });

  it('adds and withdraws without going below zero', () => {
    const entry = { id: 'e', date: now.toISOString() };
    const added = applyMove(goal(), 5000, entry);
    expect(added.goal.saved).toBe(130000);
    expect(added.goal.entries[0].amount).toBe(5000);
    const withdrawn = applyMove(goal(), -999999, entry);
    expect(withdrawn.applied).toBe(-125000);
    expect(withdrawn.goal.saved).toBe(0);
    expect(applyMove(goal({ saved: 0 }), -10, entry).applied).toBe(0);
  });

  it('charges the card rounded up and returns it rounded down', () => {
    // 100.00 USD = 1 200 000 so'm = 8000.00 RUB (150 so'm/RUB)
    expect(convertUp(10000, 'USD', 'RUB')).toBe(800000);
    expect(convertUp(1, 'UZS', 'USD')).toBe(1);
    expect(cardDelta(10000, 'USD', 'RUB')).toBe(-800000);
    expect(cardDelta(-10000, 'USD', 'RUB')).toBe(800000);
    expect(cardDelta(500, 'USD', 'USD')).toBe(-500);
  });

  it('counts net deposits in the pay period as saved', () => {
    const g = goal({
      entries: [
        { id: '1', date: new Date(2026, 5, 3).toISOString(), amount: 10000 },
        { id: '2', date: new Date(2026, 5, 9).toISOString(), amount: -2000 },
        { id: '3', date: new Date(2026, 4, 1).toISOString(), amount: 99999 },
      ],
    });
    expect(savedInPeriod([g], 'USD', new Date(2026, 5, 1), new Date(2026, 6, 1))).toBe(8000);
    expect(periodSummary([], [], 'USD', 1, now, [g]).saved).toBe(8000);
  });
});

describe('demo data stays realistic', () => {
  it('leaves money over after sending, saving and spending', () => {
    const now = new Date(2026, 11, 2, 16);
    const d = demoData(now, (key) => key);
    const s = periodSummary(d.txs, d.transfers, 'RUB', d.payday, now, d.goals);
    expect(s.income - s.expense - s.sent - s.saved).toBeGreaterThan(0);
    expect(d.goals.every((g) => g.saved === g.entries.reduce((sum, e) => sum + e.amount, 0))).toBe(true);
  });
});

describe('advisorContext', () => {
  it("faqat jamlangan raqamlar: karta raqami va nomlar chiqmaydi", () => {
    const now = new Date('2026-06-15T12:00:00');
    const d = demoData(now, (k: string) => k);
    const ctx = advisorContext(
      {
        currency: 'RUB',
        payday: d.payday,
        salary: d.salary,
        accounts: d.accounts,
        txs: d.txs,
        transfers: d.transfers,
        homes: d.homes,
        taxes: d.taxes,
        goals: d.goals,
        limits: d.limits,
      },
      now,
    );
    const json = JSON.stringify(ctx);
    for (const a of d.accounts) expect(json).not.toContain(a.last4 + '"');
    expect(ctx.monthlySalary).toBe(Math.round(d.salary / 100));
    expect(ctx.goals.length).toBe(d.goals.length);
    expect(json.length).toBeLessThan(6000);
  });
});
