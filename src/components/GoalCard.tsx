import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { goalProgress, monthlyNeed } from '../domain/goals';
import { formatMoney } from '../domain/money';
import type { Goal } from '../domain/types';
import { goalMeta, gradients } from './theme';
import { colors, IconCircle } from './ui';

export function Progress({ pct }: { pct: number }) {
  return (
    <View style={styles.track}>
      {pct > 0 ? (
        <LinearGradient
          colors={gradients.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ width: `${pct}%`, height: '100%', borderRadius: 6 }}
        />
      ) : null}
    </View>
  );
}

/** Omonat kartochkasi: nomi, progress va qancha qolgani. */
export function GoalCard({ goal }: { goal: Goal }) {
  const { t } = useTranslation();
  const { pct, remaining, done } = goalProgress(goal);
  const monthly = monthlyNeed(goal, new Date());
  const meta = goalMeta[goal.icon];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/goal', params: { id: goal.id } })}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.row}>
        <IconCircle name={meta.icon} color={meta.color} size={46} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>
            {goal.name}
          </Text>
          <Text style={styles.muted}>
            {done
              ? t('goalDone')
              : monthly
                ? t('goalMonthly', { amount: formatMoney(monthly, goal.currency) })
                : `${t('goalLeft')}: ${formatMoney(remaining, goal.currency)}`}
          </Text>
        </View>
        <Text style={styles.pct}>{pct}%</Text>
      </View>
      <Progress pct={pct} />
      <View style={styles.row}>
        <Text style={styles.amount}>{formatMoney(goal.saved, goal.currency)}</Text>
        <Text style={styles.muted}>/ {formatMoney(goal.target, goal.currency)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 16,
    gap: 12,
    boxShadow: '0px 6px 24px rgba(7, 18, 11, 0.07)',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
  pct: { fontSize: 20, fontWeight: '900', color: colors.text },
  amount: { fontSize: 16, fontWeight: '800', color: colors.text },
  track: { height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: colors.border },
});
