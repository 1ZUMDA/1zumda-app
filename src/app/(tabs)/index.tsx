import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDate } from '../../components/format';
import { MoneyOverview } from '../../components/MoneyOverview';
import { QuickSplit } from '../../components/QuickSplit';
import {
  Card,
  colors,
  DistributionBar,
  Divider,
  Icon,
  IconCircle,
  ListItem,
  Muted,
  Screen,
  SectionTitle,
  ShareIcon,
  shareMeta,
  useShareName,
  type IconName,
} from '../../components/ui';
import { allocate, FULL_PERCENT } from '../../domain/allocation';
import { dailyLimit, periodSummary } from '../../domain/analytics';
import { formatMoney, formatNumber } from '../../domain/money';
import { sendCurrency, useStore } from '../../store/useStore';

function Action(props: { icon: IconName; label: string; href: Href }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(props.href)}
      style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
    >
      <View style={styles.actionIcon}>
        <Icon name={props.icon} size={24} color={colors.primary} />
      </View>
      <Text style={styles.actionLabel} numberOfLines={2}>
        {props.label}
      </Text>
    </Pressable>
  );
}

export default function Home() {
  const { t, i18n } = useTranslation();
  const shareName = useShareName();
  const state = useStore();
  const currency = sendCurrency(state);
  const now = new Date();
  const limit = dailyLimit(state.txs, state.transfers, currency, state.payday, now);
  const summary = periodSummary(state.txs, state.transfers, currency, state.payday, now);
  const recent = state.txs.slice(0, 3);
  // Oylik summasi ma'lum bo'lsa, har bir ulushning puli ko'rsatiladi.
  const amounts = allocate(state.salary, state.shares);
  const amountOf = (id: string) =>
    amounts.ok ? amounts.parts.find((p) => p.share.id === id)?.amount : undefined;

  // Diagramma uchun: foizlar 100% ga nisbatan, qoldiq seyfga. Qat'iy summa bo'lsa taxminiy.
  const preview = allocate(
    FULL_PERCENT,
    state.shares.map((s) => (s.mode === 'fixed' ? { ...s, value: 0 } : s)),
  );

  return (
    <Screen>
      <View style={styles.hero}>
        <Text style={styles.heroLabel}>{t('todayLimit')}</Text>
        <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
          {limit ? formatMoney(limit.today, currency) : '—'}
        </Text>
        <Text style={styles.heroLabel}>
          {limit
            ? t('untilPayday', {
                days: limit.daysLeft,
                amount: formatMoney(limit.remaining, currency),
              })
            : t('noLimit')}
        </Text>
        {limit && limit.today === 0 && <Text style={styles.heroWarn}>{t('limitUsed')}</Text>}
        <View style={styles.heroStats}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroLabel}>{t('dailyAverage')}</Text>
            <Text style={styles.heroStat}>{formatMoney(summary.dailyAverage, currency)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroLabel}>{t('monthExpense')}</Text>
            <Text style={styles.heroStat}>{formatMoney(summary.expense, currency)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <Action icon="paper-plane" label={t('sendShort')} href="/send" />
        <Action icon="remove-circle" label={t('expense')} href="/expense" />
        <Action icon="pie-chart" label={t('templateShort')} href="/template" />
        <Action icon="card" label={t('cards')} href="/cards" />
      </View>

      <MoneyOverview />

      <QuickSplit />

      <SectionTitle
        title={t('template')}
        action={t('edit')}
        onAction={() => router.push('/template')}
      />
      <Card>
        {preview.ok && (
          <DistributionBar
            parts={preview.parts.map((p) => ({
              color: shareMeta[p.share.kind].color,
              value: p.amount,
            }))}
          />
        )}
        {state.shares.map((share) => {
          const amount = amountOf(share.id);
          const rule =
            share.kind === 'safe'
              ? t('rest')
              : share.mode === 'percent'
                ? `${formatNumber(share.value)}%`
                : t('fixedShort');
          const value =
            amount !== undefined
              ? formatMoney(amount, currency)
              : share.mode === 'fixed' && share.kind !== 'safe'
                ? formatMoney(share.value, currency)
                : undefined;
          return (
            <ListItem
              key={share.id}
              left={<ShareIcon kind={share.kind} />}
              title={shareName(share)}
              subtitle={value ? rule : undefined}
              value={value ?? rule}
            />
          );
        })}
        {state.salary === 0 && <Muted>{t('amountHint')}</Muted>}
      </Card>

      {recent.length > 0 && (
        <>
          <SectionTitle
            title={t('recent')}
            action={t('all')}
            onAction={() => router.push('/history')}
          />
          <Card>
            {recent.map((tx, i) => {
              const income = tx.type === 'income';
              return (
                <View key={tx.id} style={{ gap: 12 }}>
                  {i > 0 && <Divider />}
                  <ListItem
                    left={
                      <IconCircle
                        name={income ? 'arrow-down' : 'arrow-up'}
                        color={income ? colors.success : colors.danger}
                      />
                    }
                    title={income ? t('salaryTx') : tx.title}
                    subtitle={formatDate(tx.date, i18n.language)}
                    value={`${income ? '+' : '−'}${formatMoney(tx.amount, tx.currency)}`}
                    valueColor={income ? colors.success : colors.text}
                  />
                </View>
              );
            })}
          </Card>
        </>
      )}
      <Muted center>{t('demo')}</Muted>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.primaryDark, borderRadius: 24, padding: 20, gap: 6 },
  heroLabel: { color: colors.onDarkMuted, fontSize: 13 },
  heroValue: { color: colors.onDark, fontSize: 40, fontWeight: '800' },
  heroWarn: { color: '#FFC9A3', fontSize: 13, fontWeight: '700' },
  heroStats: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#FFFFFF22',
  },
  heroStat: { color: colors.onDark, fontSize: 17, fontWeight: '700', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1, alignItems: 'center', gap: 6 },
  actionIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 2px 10px rgba(15, 31, 28, 0.08)',
  },
  actionLabel: { fontSize: 12, fontWeight: '600', color: colors.text, textAlign: 'center' },
});
