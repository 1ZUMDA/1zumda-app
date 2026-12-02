import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { allDues, dueTotals } from '../domain/home';
import { formatMoney } from '../domain/money';
import { useStore } from '../store/useStore';
import { DueRow } from './DueRow';
import { taxMeta, utilityMeta } from './theme';
import { Button, colors, Icon, Notice } from './ui';
import type { TaxKind, UtilityKind } from '../domain/types';

/** Bosh sahifadagi eslatma: soliq yoki kommunal muddati o'tgan bo'lsa qizil, yaqin bo'lsa sariq. */
export function DueAlerts() {
  const { t } = useTranslation();
  const { homes, taxes } = useStore();
  const items = allDues(homes, taxes, new Date());
  const totals = dueTotals(items);
  const overdue = items.filter((i) => i.status === 'overdue');

  if (overdue.length === 0) {
    return totals.soonCount > 0 ? (
      <Notice tone="warn" text={t('alertSoon', { n: totals.soonCount })} />
    ) : null;
  }

  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <Icon name="alert-circle" size={26} color={colors.danger} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            {totals.overdueTax > 0 ? t('alertTaxOverdue') : t('alertOverdue')}
          </Text>
          <Text style={styles.sum}>{formatMoney(totals.overdue, 'UZS')}</Text>
        </View>
      </View>
      {overdue.slice(0, 2).map((item) => {
        const meta = item.kind === 'tax' ? taxMeta[item.type as TaxKind] : utilityMeta[item.type as UtilityKind];
        const title = item.kind === 'tax' ? t(`tax_${item.type}`) : t(`util_${item.type}`);
        return (
          <DueRow
            key={item.id}
            icon={meta.icon}
            color={meta.color}
            title={title}
            subtitle={item.label}
            due={item.due}
            dueDate={item.dueDate}
            onPress={() =>
              router.push({ pathname: '/pay', params: { kind: item.kind, id: item.id } })
            }
          />
        );
      })}
      <Button title={t('uyim')} kind="danger" onPress={() => router.push('/uyim')} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 24,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#F3C4BF',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 15, fontWeight: '800', color: colors.danger },
  sum: { fontSize: 22, fontWeight: '900', color: colors.danger },
});
