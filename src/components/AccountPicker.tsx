import { useTranslation } from 'react-i18next';

import { formatMoney } from '../domain/money';
import { sendCurrency, useStore } from '../store/useStore';
import { Card, Chips, Muted, Notice } from './ui';

/** Pul qaysi o'z kartamdan chiqishi. Karta yo'q bo'lsa hech narsa ko'rsatmaydi. */
export function AccountPicker({ amount }: { amount: number }) {
  const { t } = useTranslation();
  const state = useStore();
  const selected = state.accounts.find((a) => a.id === state.payFromId) ?? state.accounts[0];
  if (!selected) return null;
  const currency = sendCurrency(state);
  const lack = amount - selected.balance;

  return (
    <>
      <Card>
        <Muted>{t('payFrom')}</Muted>
        <Chips
          options={state.accounts.map((a) => ({
            value: a.id,
            label: `${a.label} •${a.last4}`,
          }))}
          value={selected.id}
          onChange={state.setPayFrom}
        />
        <Muted>
          {t('balanceLabel')}: {formatMoney(selected.balance, currency)}
        </Muted>
      </Card>
      {amount > 0 && lack > 0 && (
        <Notice tone="error" text={t('notEnoughCard', { amount: formatMoney(lack, currency) })} />
      )}
    </>
  );
}
