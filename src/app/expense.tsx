import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AccountPicker } from '../components/AccountPicker';
import { BudgetWarning } from '../components/BudgetWarning';
import { AmountInput, Button, Chips, Field, Notice, Screen } from '../components/ui';
import { dailyLimit } from '../domain/analytics';
import { cycleState, planAfterSpending } from '../domain/budget';
import { formatMoney, parseAmount } from '../domain/money';
import { sendCurrency, useStore } from '../store/useStore';

const PRESETS = ['food', 'transport', 'rent', 'phone', 'health'] as const;

export default function Expense() {
  const { t } = useTranslation();
  const state = useStore();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [invalid, setInvalid] = useState(false);

  const currency = sendCurrency(state);
  const value = parseAmount(amount) ?? 0;
  const now = new Date();
  const cycle = cycleState(state.txs, state.transfers, currency, state.payday, now);
  // Oylik hali taqsimlanmagan: xarajat boshqalarning ulushiga tegadimi?
  const plan =
    !cycle.split && state.salary > 0
      ? planAfterSpending(state.salary, state.shares, cycle.spent + value, cycle.prepaid)
      : null;
  // Taqsimlangan: o'zingizda qolgan puldan oshadimi?
  const limit =
    cycle.split
      ? dailyLimit(state.txs, state.transfers, currency, state.payday, now)
      : null;
  const lack = limit ? value - limit.remaining : 0;

  function save() {
    if (!title.trim() || !value) return setInvalid(true);
    state.addExpense(title.trim(), value);
    router.back();
  }

  return (
    <Screen footer={<Button title={t('save')} onPress={save} />}>
      <AmountInput
        label={t('amountLabel')}
        currency={currency}
        value={amount}
        onChangeText={setAmount}
        autoFocus
      />
      <Chips
        options={PRESETS.map((p) => ({ value: t(`preset_${p}`), label: t(`preset_${p}`) }))}
        value={title}
        onChange={setTitle}
      />
      {value > 0 && plan && <BudgetWarning plan={plan} currency={currency} />}
      {value > 0 && lack > 0 && (
        <Notice tone="error" text={t('overRemaining', { amount: formatMoney(lack, currency) })} />
      )}
      <AccountPicker amount={value} />
      <Field label={t('expenseTitle')} value={title} onChangeText={setTitle} />
      {invalid && <Notice tone="error" text={t('badExpense')} />}
    </Screen>
  );
}
