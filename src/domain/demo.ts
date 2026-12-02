import { planAfterSpending } from './budget';
import { quote, quoteSingle } from './quote';
import type { Account, Card, Goal, Home, Share, Tax, Transfer, Tx } from './types';

const RUB = (value: number) => value * 100;
const SALARY = RUB(100000);

/**
 * Taqdimot uchun namunaviy ma'lumot (Rossiyada ishlayotgan foydalanuvchi).
 * Sanalar "now" ga nisbatan: joriy oylik davri 12 kun oldin boshlangan.
 */
export function demoData(now: Date, t: (key: string) => string) {
  const daysAgo = (days: number, hour = 12) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, hour);
    // Bugungi yozuvlar kelajakda bo'lib qolmasin.
    return new Date(Math.min(d.getTime(), now.getTime()));
  };
  const payday = daysAgo(12).getDate();

  const cards: Card[] = [
    { id: 'demo-family', label: t('rel_family'), last4: '1111', network: 'Uzcard' },
    { id: 'demo-parents', label: t('rel_parents'), last4: '2222', network: 'Humo' },
    { id: 'demo-safe', label: t('kind_safe'), last4: '3333', network: 'Uzcard' },
  ];
  const share = (id: Share['kind'], value: number, cardId: string | null): Share => ({
    id,
    kind: id,
    name: '',
    mode: 'percent',
    value,
    cardId,
  });
  const shares = [
    share('family', 4000, 'demo-family'),
    share('parents', 2000, 'demo-parents'),
    share('self', 2500, null),
    share('safe', 0, 'demo-safe'),
  ];

  const plan = planAfterSpending(SALARY, shares, 0);
  if (!plan.ok) throw new Error(plan.error);
  const items = quote(plan.parts, 'RUB', 'UZS', cards);
  const split = (id: string, date: Date): Transfer => ({
    id,
    date: date.toISOString(),
    currency: 'RUB',
    total: items.reduce((sum, i) => sum + i.amount, 0),
    items,
  });
  const mother = quoteSingle('mother', '+998 ••• 45 67', RUB(3000), 'RUB', 'UZS')!;

  const tx = (type: Tx['type'], days: number, amount: number, title: string): Tx => ({
    id: `demo-${type}-${days}-${amount}`,
    date: daysAgo(days, type === 'income' ? 9 : 18).toISOString(),
    type,
    amount: RUB(amount),
    currency: 'RUB',
    title,
    ...(type === 'expense' ? { accountId: 'demo-main' } : {}),
  });
  const spend = (days: number, amount: number, preset: string) =>
    tx('expense', days, amount, t(`preset_${preset}`));

  const accounts: Account[] = [
    { id: 'demo-main', label: 'Asosiy', last4: '4521', network: 'Mir', balance: RUB(11300) },
  ];

  const day = (offset: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12).toISOString();
  const SOM = 100;
  const homes: Home[] = [
    {
      id: 'demo-home',
      name: t('defaultHome'),
      address: 'Toshkent sh., Chilonzor t.',
      utilities: [
        { id: 'u-el', kind: 'electricity', account: '2041876', due: 187400 * SOM, dueDate: day(4) },
        { id: 'u-gas', kind: 'gas', account: '5530912', due: 94200 * SOM, dueDate: day(-6) },
        { id: 'u-water', kind: 'water', account: '7712035', due: 0, dueDate: day(12) },
        { id: 'u-trash', kind: 'trash', account: '3300481', due: 12000 * SOM, dueDate: day(18) },
        { id: 'u-net', kind: 'internet', account: '9087654', due: 120000 * SOM, dueDate: day(9) },
      ],
    },
  ];
  const year = String(now.getFullYear());
  const taxes: Tax[] = [
    { id: `tax-land-${year}`, kind: 'land', period: year, due: 180000 * SOM, dueDate: day(-12) },
    { id: `tax-property-${year}`, kind: 'property', period: year, due: 640000 * SOM, dueDate: day(25) },
    { id: `tax-vehicle-${year}`, kind: 'vehicle', period: year, due: 0, dueDate: day(60) },
  ];

  const USD = 100;
  const month = (n: number) =>
    new Date(now.getFullYear(), now.getMonth() + n, now.getDate(), 12).toISOString();
  const entry = (id: string, ago: number, amount: number) => ({
    id,
    date: daysAgo(ago, 11).toISOString(),
    amount: amount * USD,
    accountId: 'demo-main',
  });
  const goals: Goal[] = [
    {
      id: 'g-car',
      name: t('goalDemoCar'),
      icon: 'car',
      currency: 'USD',
      target: 5000 * USD,
      saved: 1850 * USD,
      deadline: month(14),
      entries: [entry('e3', 3, 450), entry('e2', 20, 600), entry('e1', 45, 800)],
    },
    {
      id: 'g-trip',
      name: t('goalDemoTrip'),
      icon: 'airplane',
      currency: 'USD',
      target: 1500 * USD,
      saved: 420 * USD,
      deadline: month(8),
      entries: [entry('e4', 9, 420)],
    },
  ];

  return {
    goals,
    homes,
    taxes,
    payments: [],
    direction: 'toUZ' as const,
    foreign: 'RUB' as const,
    payday,
    salary: SALARY,
    cards,
    accounts,
    payFromId: 'demo-main',
    shares,
    limits: { mother: RUB(5000) },
    transfers: [
      { id: 'demo-mother', date: daysAgo(4).toISOString(), currency: 'RUB' as const, total: RUB(3000), items: [mother] },
      split('demo-split', daysAgo(12, 10)),
      split('demo-split-prev', daysAgo(42, 10)),
    ],
    txs: [
      spend(0, 350, 'food'),
      spend(1, 600, 'transport'),
      spend(3, 2100, 'food'),
      spend(6, 800, 'phone'),
      spend(8, 1900, 'food'),
      spend(10, 5200, 'rent'),
      spend(11, 750, 'health'),
      tx('income', 12, 100000, ''),
      spend(17, 4300, 'food'),
      spend(24, 6000, 'rent'),
      spend(31, 3900, 'food'),
      spend(36, 2200, 'transport'),
      tx('income', 42, 100000, ''),
    ],
  };
}
