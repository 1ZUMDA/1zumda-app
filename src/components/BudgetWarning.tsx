import { useTranslation } from 'react-i18next';

import type { Plan } from '../domain/budget';
import { formatMoney } from '../domain/money';
import type { Currency } from '../domain/types';
import { Notice, useShareName } from './ui';

/** Xarajat shaxsiy ulushdan oshsa, qizil ogohlantirish. */
export function BudgetWarning({ plan, currency }: { plan: Plan; currency: Currency }) {
  const { t } = useTranslation();
  const shareName = useShareName();
  const money = (value: number) => formatMoney(value, currency);

  if (!plan.ok || plan.over === 0) return null;
  const lines = plan.short.map((s) =>
    t('shortFor', { name: shareName(s.share), amount: money(s.missing) }),
  );
  return (
    <Notice tone="error" text={[t('overOwn', { amount: money(plan.over) }), ...lines].join('\n')} />
  );
}
