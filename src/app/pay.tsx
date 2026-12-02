import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { AccountPicker } from '../components/AccountPicker';
import { useDueText } from '../components/dueText';
import { taxMeta, utilityMeta } from '../components/theme';
import {
  AmountInput,
  Button,
  Card,
  Chips,
  colors,
  Icon,
  IconCircle,
  ListItem,
  Muted,
  Notice,
  Screen,
  StatusPill,
} from '../components/ui';
import { payCost } from '../domain/home';
import { formatMoney, formatNumber, parseAmount } from '../domain/money';
import { gov } from '../services/gov';
import { sendCurrency, useStore } from '../store/useStore';

export default function Pay() {
  const { t } = useTranslation();
  const { kind, id } = useLocalSearchParams<{ kind: 'utility' | 'tax'; id: string }>();
  const state = useStore();
  const describe = useDueText();
  const currency = sendCurrency(state);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ amount: number; title: string } | null>(null);
  const sending = useRef(false);

  const utility = state.homes.flatMap((h) => h.utilities).find((u) => u.id === id);
  const tax = state.taxes.find((x) => x.id === id);
  const target = kind === 'utility' ? utility : tax;

  if (done) {
    return (
      <Screen footer={<Button title={t('done')} onPress={() => router.back()} />}>
        <View style={styles.success}>
          <View style={styles.check}>
            <Icon name="checkmark" size={44} color={colors.ink} />
          </View>
          <Text style={styles.successTitle}>{t('paySuccess')}</Text>
          <Text style={styles.successAmount}>{done.title}</Text>
          <Text style={styles.successAmount}>{formatMoney(done.amount, 'UZS')}</Text>
        </View>
        <Muted center>{t('demo')}</Muted>
      </Screen>
    );
  }
  if (!target) return null;

  const title =
    kind === 'utility' && utility ? t(`util_${utility.kind}`) : tax ? t(`tax_${tax.kind}`) : '';
  const meta =
    kind === 'utility' && utility ? utilityMeta[utility.kind] : tax ? taxMeta[tax.kind] : null;
  const subtitle =
    kind === 'utility' && utility
      ? `${t('accountShort')} •••${utility.account.slice(-4)}`
      : tax
        ? t('taxPeriod', { year: tax.period })
        : '';
  const { status, text } = describe(target);

  // Bo'sh bo'lsa to'liq qarz to'lanadi. Qarzdan ko'pi qarz summasigacha kamaytiriladi.
  const typed = input.trim() === '' ? target.due : (parseAmount(input) ?? 0);
  const amount = Math.min(typed, target.due);
  const cost = payCost(amount, currency);
  const account = state.accounts.find((a) => a.id === state.payFromId) ?? state.accounts[0];
  const short = !!account && cost.total > account.balance;

  async function confirm() {
    if (sending.current || amount <= 0 || !target) return;
    sending.current = true;
    setBusy(true);
    try {
      await gov.pay({ kind, id, amount });
      const payTitle = `${t('uyim')} · ${title}`;
      state.payDue({ kind, id, amount, title: payTitle, accountId: account?.id });
      setDone({ amount, title });
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <Screen
      footer={
        <Button
          icon={short ? 'warning' : 'card'}
          title={
            busy
              ? t('sending')
              : t(short ? 'payAnyway' : 'payNow', { amount: formatMoney(amount, 'UZS') })
          }
          disabled={busy || amount <= 0}
          onPress={confirm}
        />
      }
    >
      <Card>
        <ListItem
          left={meta ? <IconCircle name={meta.icon} color={status === 'overdue' ? colors.danger : meta.color} size={46} /> : undefined}
          title={title}
          subtitle={subtitle}
          right={<StatusPill tone={status} text={text} />}
        />
        <Muted>{t('dueOn', { date: describe(target).date })}</Muted>
        <Text style={[styles.due, status === 'overdue' && { color: colors.danger }]}>
          {formatMoney(target.due, 'UZS')}
        </Text>
      </Card>

      <AmountInput
        label={t('payAmount')}
        currency="UZS"
        value={input}
        placeholder={formatNumber(target.due)}
        onChangeText={setInput}
        editable={!busy}
      />
      <Chips
        options={[{ value: 'full', label: t('fullDue') }]}
        value={input === '' ? 'full' : ''}
        onChange={() => !busy && setInput('')}
      />
      {typed > target.due && <Notice tone="warn" text={t('overPay')} />}

      <AccountPicker amount={cost.total} />
      {!account && <Notice text={t('noCardsPay')} />}

      <Card>
        <View style={styles.line}>
          <Muted>{t('atMarketRate')}</Muted>
          <Text style={styles.lineValue}>{formatMoney(cost.market, currency)}</Text>
        </View>
        <View style={styles.line}>
          <Muted>{t('rateMargin')}</Muted>
          <Text style={styles.lineValue}>{formatMoney(cost.margin, currency)}</Text>
        </View>
        <View style={styles.line}>
          <Muted>{t('commission')}</Muted>
          <Text style={styles.lineValue}>{formatMoney(cost.fee, currency)}</Text>
        </View>
        <View style={styles.line}>
          <Text style={styles.lineTotal}>{t('totalCharged')}</Text>
          <Text style={styles.lineTotal}>{formatMoney(cost.total, currency)}</Text>
        </View>
      </Card>
      <Muted center>{t('demo')}</Muted>
    </Screen>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  lineValue: { fontWeight: '700', color: colors.text },
  lineTotal: { fontWeight: '900', fontSize: 16, color: colors.text },
  due: { fontSize: 30, fontWeight: '900', color: colors.text, letterSpacing: -0.6 },
  success: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  check: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  successAmount: { fontSize: 18, color: colors.muted },
});
