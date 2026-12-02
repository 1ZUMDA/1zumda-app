import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatDate } from '../../components/format';
import { MoneyOverview } from '../../components/MoneyOverview';
import { QuickSplit } from '../../components/QuickSplit';
import {
  Card,
  colors,
  Divider,
  Icon,
  IconCircle,
  ListItem,
  Muted,
  Screen,
  SectionTitle,
  type IconName,
} from '../../components/ui';
import { Hero } from '../../components/visual';
import { dailyLimit, periodSummary } from '../../domain/analytics';
import { formatMoney } from '../../domain/money';
import { sendCurrency, useStore } from '../../store/useStore';

function Action(props: { icon: IconName; label: string; href: Href; main?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(props.href)}
      style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
    >
      <View style={[styles.actionIcon, props.main && { backgroundColor: colors.accent }]}>
        <Icon name={props.icon} size={23} color={props.main ? colors.primaryDark : colors.onDark} />
      </View>
      <Text style={styles.actionLabel} numberOfLines={1}>
        {props.label}
      </Text>
    </Pressable>
  );
}

export default function Home() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const state = useStore();
  const currency = sendCurrency(state);
  const now = new Date();
  const limit = dailyLimit(state.txs, state.transfers, currency, state.payday, now);
  const summary = periodSummary(state.txs, state.transfers, currency, state.payday, now);
  const recent = state.txs.slice(0, 3);

  return (
    <Screen>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={{ flex: 1 }}>
          <Muted>{t('hello')} 👋</Muted>
          <Text style={styles.brand}>{t('appName')}</Text>
        </View>
        <View style={styles.badge}>
          <Icon name="flask" size={14} color={colors.primary} />
          <Text style={styles.badgeText}>DEMO</Text>
        </View>
      </View>

      <Hero>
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
          <View style={styles.stat}>
            <Text style={styles.statLabel}>{t('dailyAverage')}</Text>
            <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatMoney(summary.dailyAverage, currency)}
            </Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>{t('monthExpense')}</Text>
            <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
              {formatMoney(summary.expense, currency)}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Action main icon="paper-plane" label={t('sendShort')} href="/send" />
          <Action icon="remove-circle" label={t('expense')} href="/expense" />
          <Action icon="pie-chart" label={t('templateShort')} href="/template" />
          <Action icon="card" label={t('cards')} href="/cards" />
        </View>
      </Hero>

      <MoneyOverview />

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
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 4 },
  brand: { fontSize: 28, fontWeight: '900', color: colors.text, letterSpacing: -0.8 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.primarySoft,
  },
  badgeText: { fontSize: 11, fontWeight: '800', color: colors.primary },
  heroLabel: { color: colors.onDarkMuted, fontSize: 13 },
  heroValue: { color: colors.onDark, fontSize: 44, fontWeight: '900', letterSpacing: -1.2 },
  heroWarn: { color: '#FFD0AE', fontSize: 13, fontWeight: '700' },
  heroStats: { flexDirection: 'row', gap: 10, marginTop: 10 },
  stat: { flex: 1, borderRadius: 16, padding: 12, backgroundColor: '#FFFFFF14' },
  statLabel: { color: colors.onDarkMuted, fontSize: 11 },
  statValue: { color: colors.onDark, fontSize: 17, fontWeight: '800', marginTop: 3 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 16 },
  action: { flex: 1, alignItems: 'center', gap: 7 },
  actionIcon: {
    width: 54,
    height: 54,
    borderRadius: 20,
    backgroundColor: '#FFFFFF1F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { color: colors.onDark, fontSize: 11, fontWeight: '700' },
});
