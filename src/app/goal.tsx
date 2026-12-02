import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, Text } from 'react-native';

import { AccountPicker } from '../components/AccountPicker';
import { formatDate } from '../components/format';
import { Progress } from '../components/GoalCard';
import { goalMeta } from '../components/theme';
import {
  AmountInput,
  Button,
  Card,
  Chips,
  colors,
  IconCircle,
  ListItem,
  Muted,
  Notice,
  Screen,
  SectionTitle,
  Segmented,
} from '../components/ui';
import { Donut } from '../components/visual';
import { cardDelta, goalProgress, monthlyNeed, monthsLeft } from '../domain/goals';
import { formatMoney, parseAmount } from '../domain/money';
import { sendCurrency, useStore } from '../store/useStore';

type Mode = 'deposit' | 'withdraw';

export default function GoalScreen() {
  const { t, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useStore();
  const goal = state.goals.find((g) => g.id === id);
  const [mode, setMode] = useState<Mode>('deposit');
  const [input, setInput] = useState('');
  const card = sendCurrency(state);

  if (!goal) return null;
  const now = new Date();
  const meta = goalMeta[goal.icon];
  const { pct, remaining, done } = goalProgress(goal);
  const monthly = monthlyNeed(goal, now);
  const pastDue = !!goal.deadline && !done && monthsLeft(goal.deadline, now) === 0;
  const account = state.accounts.find((a) => a.id === state.payFromId) ?? state.accounts[0];

  const typed = parseAmount(input) ?? 0;
  const deposit = mode === 'deposit';
  const tooMuch = !deposit && typed > goal.saved;
  const amount = deposit ? typed : Math.min(typed, goal.saved);
  // Kartadagi o'zgarish (manfiy = yechiladi).
  const delta = cardDelta(deposit ? amount : -amount, goal.currency, card);
  const short = deposit && !!account && -delta > account.balance;

  function confirm() {
    if (amount <= 0 || !goal) return;
    state.goalMove({ id: goal.id, amount: deposit ? amount : -amount, accountId: account?.id });
    setInput('');
  }

  const close = () =>
    goal &&
    Alert.alert(t('closeGoalAsk'), goal.saved > 0 ? t('refundNote', { amount: formatMoney(goal.saved, goal.currency) }) : goal.name, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('closeGoal'),
        style: 'destructive',
        onPress: () => {
          state.removeGoal(goal.id, account?.id);
          router.back();
        },
      },
    ]);

  return (
    <Screen
      footer={
        <Button
          icon={short ? 'warning' : deposit ? 'add-circle' : 'arrow-undo'}
          title={
            amount <= 0
              ? t(deposit ? 'deposit' : 'withdraw')
              : deposit
                ? t(short ? 'depositAnyway' : 'depositNow', { amount: formatMoney(amount, goal.currency) })
                : t('withdrawNow', { amount: formatMoney(amount, goal.currency) })
          }
          disabled={amount <= 0}
          onPress={confirm}
        />
      }
    >
      <Card>
        <ListItem
          left={<IconCircle name={meta.icon} color={meta.color} size={46} />}
          title={goal.name}
          subtitle={goal.deadline ? t('goalUntil', { date: formatDate(goal.deadline, i18n.language) }) : undefined}
        />
        <Donut
          parts={[{ color: colors.primary, value: Math.max(goal.saved, 0) }, { color: colors.border, value: remaining }]}
        >
          <Text style={styles.pct}>{pct}%</Text>
          <Muted>{formatMoney(goal.saved, goal.currency)}</Muted>
        </Donut>
        <Progress pct={pct} />
        <ListItem title={t('goalSaved')} value={formatMoney(goal.saved, goal.currency)} />
        <ListItem title={t('goalTarget')} value={formatMoney(goal.target, goal.currency)} />
        <ListItem title={t('goalLeft')} value={formatMoney(remaining, goal.currency)} />
        {done ? <Notice text={t('goalDone')} /> : null}
        {monthly ? <Notice text={t('goalMonthly', { amount: formatMoney(monthly, goal.currency) })} /> : null}
        {pastDue ? <Notice tone="error" text={t('goalPastDue', { amount: formatMoney(remaining, goal.currency) })} /> : null}
      </Card>

      <Segmented<Mode>
        options={[
          { value: 'deposit', label: t('deposit') },
          { value: 'withdraw', label: t('withdraw') },
        ]}
        value={mode}
        onChange={setMode}
      />
      <AmountInput label={t('depositAmount')} currency={goal.currency} value={input} onChangeText={setInput} />
      <Chips
        options={[
          ...(deposit && monthly ? [{ value: String(monthly), label: formatMoney(monthly, goal.currency) }] : []),
          ...(deposit && remaining > 0 ? [{ value: String(remaining), label: t('goalLeft') }] : []),
          ...(!deposit && goal.saved > 0 ? [{ value: String(goal.saved), label: t('goalSaved') }] : []),
        ]}
        value=""
        onChange={(v) => setInput(String(Number(v) / 100))}
      />
      {tooMuch && <Notice tone="warn" text={t('withdrawTooMuch')} />}
      {goal.currency !== card && amount > 0 && (
        <Muted center>
          {deposit
            ? t('fromCardAmount', { amount: formatMoney(-delta, card) })
            : t('toCardAmount', { amount: formatMoney(delta, card) })}
        </Muted>
      )}
      {deposit && <AccountPicker amount={-delta} />}

      <SectionTitle title={t('goalHistory')} />
      <Card>
        {goal.entries.length === 0 ? (
          <Muted>{t('noEntries')}</Muted>
        ) : (
          goal.entries.slice(0, 10).map((e) => (
            <ListItem
              key={e.id}
              left={<IconCircle name={e.amount >= 0 ? 'arrow-down' : 'arrow-up'} color={e.amount >= 0 ? colors.success : colors.danger} size={36} />}
              title={t(e.amount >= 0 ? 'deposit' : 'withdraw')}
              subtitle={formatDate(e.date, i18n.language)}
              value={`${e.amount >= 0 ? '+' : '−'}${formatMoney(Math.abs(e.amount), goal.currency)}`}
              valueColor={e.amount >= 0 ? colors.success : colors.text}
            />
          ))
        )}
      </Card>
      <Button icon="trash-outline" title={t('closeGoal')} kind="danger" onPress={close} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pct: { fontSize: 34, fontWeight: '900', color: colors.text },
});
