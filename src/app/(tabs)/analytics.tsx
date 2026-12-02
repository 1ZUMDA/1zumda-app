import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import {
  Button,
  Card,
  colors,
  IconCircle,
  ListItem,
  Muted,
  Screen,
  SectionTitle,
  shareMeta,
  type IconName,
} from '../../components/ui';
import { relationMeta } from '../../components/theme';
import { Donut } from '../../components/visual';
import { periodSummary } from '../../domain/analytics';
import { sentByRelation } from '../../domain/recipient';
import { formatMoney } from '../../domain/money';
import type { Relation } from '../../domain/types';
import { sendCurrency, useStore } from '../../store/useStore';

export default function Analytics() {
  const { t } = useTranslation();
  const state = useStore();
  const currency = sendCurrency(state);
  const s = periodSummary(state.txs, state.transfers, currency, state.payday, new Date(), state.goals);
  const money = (value: number) => formatMoney(value, currency);
  const people = Object.entries(sentByRelation(state.transfers, currency, state.payday, new Date())) as [
    Relation,
    number,
  ][];
  const left = s.income - s.expense - s.sent - s.saved;

  const flows: { icon: IconName; color: string; label: string; value: number }[] = [
    { icon: 'paper-plane', color: shareMeta.family.color, label: t('sent'), value: s.sent },
    { icon: 'lock-closed', color: shareMeta.safe.color, label: t('saved'), value: s.saved },
    { icon: 'cart', color: colors.danger, label: t('expense'), value: s.expense },
    { icon: 'wallet', color: shareMeta.self.color, label: t('left'), value: left },
  ];

  return (
    <Screen footer={<Button icon="add" title={t('addExpense')} onPress={() => router.push('/expense')} />}>
      <Card>
        <Muted center>{t('thisMonth')}</Muted>
        <Donut
          size={200}
          stroke={22}
          parts={flows.map((f) => ({ color: f.color, value: Math.max(0, f.value) }))}
        >
          <Muted>{t('income')}</Muted>
          <Text style={styles.big} numberOfLines={1} adjustsFontSizeToFit>
            {money(s.income)}
          </Text>
        </Donut>
        {flows
          .filter((f) => s.income > 0 || f.value >= 0)
          .map((f) => (
          <ListItem
            key={f.label}
            left={<IconCircle name={f.icon} color={f.color} />}
            title={f.label}
            value={money(f.value)}
            valueColor={f.value < 0 ? colors.danger : undefined}
            caption={s.income > 0 ? `${Math.round((f.value / s.income) * 100)}%` : undefined}
          />
        ))}
      </Card>

      {people.length > 0 && (
        <>
          <SectionTitle title={t('byPerson')} />
          <Card>
            {people.map(([relation, value]) => {
              const limit = state.limits[relation];
              return (
                <ListItem
                  key={relation}
                  left={
                    <IconCircle
                      name={relationMeta[relation].icon}
                      color={relationMeta[relation].color}
                    />
                  }
                  title={t(`rel_${relation}`)}
                  value={money(value)}
                  valueColor={limit && value > limit ? colors.danger : undefined}
                  caption={limit ? t('ofLimit', { limit: money(limit) }) : undefined}
                />
              );
            })}
          </Card>
        </>
      )}

      <SectionTitle title={t('expense')} />
      <View style={styles.tiles}>
        <Card style={styles.tile}>
          <Muted>{t('dailyAverage')}</Muted>
          <Text style={styles.stat}>{money(s.dailyAverage)}</Text>
        </Card>
        <Card style={styles.tile}>
          <Muted>{t('vsPrev')}</Muted>
          <Text style={styles.stat}>{money(s.prevExpense)}</Text>
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  big: { fontSize: 22, fontWeight: '800', color: colors.text, maxWidth: 140 },
  tiles: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1, justifyContent: 'space-between' },
  stat: { fontSize: 20, fontWeight: '800', color: colors.text },
});
