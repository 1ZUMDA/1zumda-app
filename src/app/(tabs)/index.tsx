import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DueAlerts } from '../../components/DueAlerts';
import { GoalCard } from '../../components/GoalCard';
import { formatDate } from '../../components/format';
import { Logo } from '../../components/Logo';
import { MoneyOverview } from '../../components/MoneyOverview';
import { QuickSend } from '../../components/QuickSend';
import { QuickSplit } from '../../components/QuickSplit';
import { gradients } from '../../components/theme';
import {
  Card,
  colors,
  Divider,
  Icon,
  IconCircle,
  ListItem,
  Muted,
  SectionTitle,
  type IconName,
} from '../../components/ui';
import { DarkScreen } from '../../components/visual';
import { dailyLimit, periodSummary } from '../../domain/analytics';
import { formatMoney } from '../../domain/money';
import { sendCurrency, useStore } from '../../store/useStore';

function Action(props: { icon: IconName; label: string; href: Href; light?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(props.href)}
      style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
    >
      <View style={[styles.actionIcon, props.light && { backgroundColor: colors.onDark }]}>
        <Icon name={props.icon} size={24} color={props.light ? colors.ink : colors.accent} />
      </View>
      <Text style={styles.actionLabel} numberOfLines={1}>
        {props.label}
      </Text>
    </Pressable>
  );
}

export default function Home() {
  const { t, i18n } = useTranslation();
  const state = useStore();
  const [hidden, setHidden] = useState(false);
  const currency = sendCurrency(state);
  const now = new Date();
  const limit = dailyLimit(state.txs, state.transfers, currency, state.payday, now);
  const summary = periodSummary(state.txs, state.transfers, currency, state.payday, now, state.goals);
  const recent = state.txs.slice(0, 3);
  const total = state.accounts.reduce((sum, a) => sum + a.balance, 0);

  const top = (
    <>
      <View style={styles.header}>
        <Logo size={46} />
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>{t('hello')} 👋</Text>
          <Text style={styles.brand}>{t('appName')}</Text>
        </View>
        <View style={styles.badge}>
          <Icon name="flask" size={14} color={colors.accent} />
          <Text style={styles.badgeText}>DEMO</Text>
        </View>
      </View>

      <View style={styles.balanceRow}>
        <Text style={styles.hello}>{t('totalBalance')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="hide balance"
          hitSlop={10}
          onPress={() => setHidden((h) => !h)}
        >
          <Icon name={hidden ? 'eye-off' : 'eye'} size={20} color={colors.onDarkMuted} />
        </Pressable>
      </View>
      <Text style={[styles.balance, total < 0 && !hidden && { color: '#FF9C92' }]} numberOfLines={1} adjustsFontSizeToFit>
        {state.accounts.length === 0 ? '—' : hidden ? '••••••' : formatMoney(total, currency)}
      </Text>

      <View style={styles.actions}>
        <Action icon="paper-plane" label={t('sendShort')} href="/send" />
        <Action icon="remove-circle" label={t('expense')} href="/expense" />
        <Action icon="pie-chart" label={t('templateShort')} href="/template" />
        <Action light icon="card" label={t('cards')} href="/cards" />
      </View>
    </>
  );

  return (
    <View style={{ flex: 1 }}>
    <DarkScreen top={top}>
      <DueAlerts />

      <LinearGradient
        colors={gradients.lime}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.limitCard}
      >
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.limitTitle}>{t('todayLimit')}</Text>
          <Text style={styles.limitValue} numberOfLines={1} adjustsFontSizeToFit>
            {limit ? formatMoney(limit.today, currency) : '—'}
          </Text>
          <Text style={styles.limitSub}>
            {limit
              ? t('untilPayday', {
                  days: limit.daysLeft,
                  amount: formatMoney(limit.remaining, currency),
                })
              : t('noLimit')}
          </Text>
          {limit && limit.today === 0 && <Text style={styles.limitWarn}>{t('limitUsed')}</Text>}
          <View style={styles.pills}>
            <View style={styles.pill}>
              <Text style={styles.pillText} numberOfLines={1}>
                {t('dailyAverage')}: {formatMoney(summary.dailyAverage, currency)}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.limitIcon}>
          <Icon name="wallet" size={34} color={colors.accent} />
        </View>
      </LinearGradient>

      <QuickSend />
      <MoneyOverview />
      <SectionTitle
        title={t('goalsTitle')}
        action={state.goals.length > 0 ? t('all') : t('addGoal')}
        onAction={() => router.push(state.goals.length > 0 ? '/goals' : '/add-goal')}
      />
      {state.goals.length === 0 ? (
        <Card>
          <Muted>{t('noGoals')}</Muted>
        </Card>
      ) : (
        state.goals.slice(0, 2).map((goal) => <GoalCard key={goal.id} goal={goal} />)
      )}

      <QuickSplit />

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
                <View key={tx.id} style={{ gap: 14 }}>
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
    </DarkScreen>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('advisorTitle')}
      onPress={() => router.push('/advisor')}
      style={({ pressed }) => [styles.fab, pressed && { opacity: 0.8 }]}
    >
      <Icon name="sparkles" size={26} color={colors.accent} />
    </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hello: { color: colors.onDarkMuted, fontSize: 13 },
  brand: { color: colors.onDark, fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#FFFFFF1A',
  },
  badgeText: { fontSize: 11, fontWeight: '800', color: colors.accent },
  balanceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 22 },
  balance: { color: colors.onDark, fontSize: 44, fontWeight: '900', letterSpacing: -1.2 },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.ink,
    borderWidth: 2,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 6px 16px rgba(6, 20, 12, 0.35)',
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  action: { flex: 1, alignItems: 'center', gap: 8 },
  actionIcon: {
    width: '100%',
    height: 62,
    borderRadius: 22,
    backgroundColor: '#FFFFFF14',
    borderWidth: 1,
    borderColor: '#FFFFFF1F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { color: colors.onDark, fontSize: 11, fontWeight: '700' },
  limitCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 28, padding: 18 },
  limitTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  limitValue: { color: colors.ink, fontSize: 34, fontWeight: '900', letterSpacing: -0.8 },
  limitSub: { color: '#1E3A24', fontSize: 12 },
  limitWarn: { color: '#8A1F15', fontSize: 12, fontWeight: '800' },
  pills: { flexDirection: 'row', marginTop: 8 },
  pill: { backgroundColor: colors.ink, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
  pillText: { color: colors.accent, fontSize: 12, fontWeight: '800' },
  limitIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
