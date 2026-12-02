import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { goalMeta } from '../components/theme';
import {
  AmountInput,
  Button,
  Card,
  Chips,
  colors,
  Field,
  Icon,
  Muted,
  Notice,
  Screen,
} from '../components/ui';
import { GOAL_ICONS } from '../domain/goals';
import { parseAmount } from '../domain/money';
import type { Currency, GoalIcon } from '../domain/types';
import { sendCurrency, useStore } from '../store/useStore';

const CURRENCIES: Currency[] = ['USD', 'EUR', 'RUB', 'UZS', 'KRW', 'KZT', 'TRY', 'AED'];
const MONTHS = ['0', '6', '12', '24', '36'] as const;

export default function AddGoal() {
  const { t } = useTranslation();
  const state = useStore();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<GoalIcon>('car');
  const [currency, setCurrency] = useState<Currency>(sendCurrency(state));
  const [amount, setAmount] = useState('');
  const [months, setMonths] = useState<(typeof MONTHS)[number]>('0');
  const [invalid, setInvalid] = useState(false);

  function save() {
    const target = parseAmount(amount);
    if (!name.trim() || !target) return setInvalid(true);
    const now = new Date();
    state.addGoal({
      name: name.trim(),
      icon,
      currency,
      target,
      deadline:
        months === '0'
          ? undefined
          : new Date(now.getFullYear(), now.getMonth() + Number(months), now.getDate(), 12).toISOString(),
    });
    router.back();
  }

  return (
    <Screen footer={<Button icon="checkmark" title={t('addGoal')} onPress={save} />}>
      <Card>
        <Field
          label={t('goalName')}
          value={name}
          placeholder={t('goalNameHint')}
          onChangeText={setName}
        />
        <View style={styles.icons}>
          {GOAL_ICONS.map((g) => {
            const on = g === icon;
            return (
              <Pressable
                key={g}
                accessibilityRole="button"
                accessibilityLabel={g}
                accessibilityState={{ selected: on }}
                onPress={() => setIcon(g)}
                style={[styles.iconBtn, on && { backgroundColor: colors.ink }]}
              >
                <Icon name={goalMeta[g].icon} size={24} color={on ? colors.accent : goalMeta[g].color} />
              </Pressable>
            );
          })}
        </View>
      </Card>

      <AmountInput label={t('goalTarget')} currency={currency} value={amount} onChangeText={setAmount} />
      <Card>
        <Muted>{t('goalCurrency')}</Muted>
        <Chips<Currency>
          options={CURRENCIES.map((c) => ({ value: c, label: c }))}
          value={currency}
          onChange={setCurrency}
        />
      </Card>

      <Card>
        <Muted>{t('goalDeadline')}</Muted>
        <Chips<(typeof MONTHS)[number]>
          options={MONTHS.map((m) => ({
            value: m,
            label: m === '0' ? t('noDeadline') : t('monthsN', { n: m }),
          }))}
          value={months}
          onChange={setMonths}
        />
      </Card>
      {invalid && <Notice tone="error" text={t('badGoal')} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  icons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
