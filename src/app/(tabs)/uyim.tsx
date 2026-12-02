import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { formatDate } from '../../components/format';
import { DueRow } from '../../components/DueRow';
import { taxMeta, utilityMeta } from '../../components/theme';
import {
  Button,
  Card,
  colors,
  Empty,
  Icon,
  IconButton,
  IconCircle,
  ListItem,
  Muted,
  Notice,
  Segmented,
  SectionTitle,
} from '../../components/ui';
import { DarkScreen } from '../../components/visual';
import { allDues, dueTotals } from '../../domain/home';
import { formatMoney } from '../../domain/money';
import { gov } from '../../services/gov';
import { useStore } from '../../store/useStore';

type Tab = 'utilities' | 'taxes';

export default function Uyim() {
  const { t, i18n } = useTranslation();
  const state = useStore();
  const [tab, setTab] = useState<Tab>('utilities');
  const [homeId, setHomeId] = useState('');
  const [loading, setLoading] = useState(false);
  const now = new Date();
  const items = allDues(state.homes, state.taxes, now);
  const totals = dueTotals(items);
  const home = state.homes.find((h) => h.id === homeId) ?? state.homes[0];
  const overdueTax = items.filter((i) => i.kind === 'tax' && i.status === 'overdue');

  const pay = (kind: 'utility' | 'tax', id: string) =>
    router.push({ pathname: '/pay', params: { kind, id } });

  async function loadTaxes() {
    setLoading(true);
    try {
      state.setTaxes(await gov.fetchTaxes(new Date()));
    } finally {
      setLoading(false);
    }
  }

  const confirmRemove = () =>
    home &&
    Alert.alert(t('removeQuestion'), home.name, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('remove'), style: 'destructive', onPress: () => state.removeHome(home.id) },
    ]);

  const top = (
    <>
      <Text style={styles.title}>{t('uyim')}</Text>
      <Text style={styles.label}>{t('totalDue')}</Text>
      <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit>
        {formatMoney(totals.total, 'UZS')}
      </Text>
      {totals.overdue > 0 ? (
        <View style={styles.overdue}>
          <Icon name="alert-circle" size={16} color="#FFB4AB" />
          <Text style={styles.overdueText}>
            {t('overdueTotal')}: {formatMoney(totals.overdue, 'UZS')}
          </Text>
        </View>
      ) : null}
    </>
  );

  return (
    <DarkScreen top={top}>
      <Segmented<Tab>
        options={[
          { value: 'utilities', label: t('utilities') },
          { value: 'taxes', label: t('taxesTab') },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'utilities' &&
        (!home ? (
          <Card>
            <Empty icon="business" text={t('noHome')} />
            <Button icon="add" title={t('addHome')} onPress={() => router.push('/add-home')} />
          </Card>
        ) : (
          <>
            {state.homes.length > 1 && (
              <View style={styles.homes}>
                {state.homes.map((h) => (
                  <Button
                    key={h.id}
                    title={h.name}
                    kind={h.id === home.id ? 'primary' : 'secondary'}
                    onPress={() => setHomeId(h.id)}
                  />
                ))}
              </View>
            )}
            <Card>
              <ListItem
                left={<IconCircle name="business" color={colors.primary} size={44} />}
                title={home.name}
                subtitle={home.address || undefined}
                right={
                  <IconButton
                    name="trash-outline"
                    label={t('remove')}
                    color={colors.danger}
                    onPress={confirmRemove}
                  />
                }
              />
              {home.utilities.map((u) => (
                <DueRow
                  key={u.id}
                  icon={utilityMeta[u.kind].icon}
                  color={utilityMeta[u.kind].color}
                  title={t(`util_${u.kind}`)}
                  subtitle={`${t('accountShort')} •••${u.account.slice(-4)}`}
                  due={u.due}
                  dueDate={u.dueDate}
                  onPress={() => pay('utility', u.id)}
                />
              ))}
            </Card>
            <Button
              icon="add"
              title={t('addHome')}
              kind="secondary"
              onPress={() => router.push('/add-home')}
            />
          </>
        ))}

      {tab === 'taxes' &&
        (state.taxes.length === 0 ? (
          <Card>
            <Empty icon="document-text" text={t('noTaxes')} />
            <Button
              icon="search"
              title={loading ? t('checking') : t('checkTaxes')}
              disabled={loading}
              onPress={loadTaxes}
            />
            <Muted center>{t('taxHint')}</Muted>
          </Card>
        ) : (
          <>
            {overdueTax.length > 0 && (
              <Notice
                tone="error"
                text={`${t('alertTaxOverdue')} ${formatMoney(
                  overdueTax.reduce((sum, i) => sum + i.due, 0),
                  'UZS',
                )}`}
              />
            )}
            <Card>
              {state.taxes.map((tax) => (
                <DueRow
                  key={tax.id}
                  icon={taxMeta[tax.kind].icon}
                  color={taxMeta[tax.kind].color}
                  title={t(`tax_${tax.kind}`)}
                  subtitle={t('taxPeriod', { year: tax.period })}
                  due={tax.due}
                  dueDate={tax.dueDate}
                  onPress={() => pay('tax', tax.id)}
                />
              ))}
            </Card>
            <Muted center>{t('taxHint')}</Muted>
          </>
        ))}

      {state.payments.length > 0 && (
        <>
          <SectionTitle title={t('recentPayments')} />
          <Card>
            {state.payments.slice(0, 5).map((p) => (
              <ListItem
                key={p.id}
                left={<IconCircle name="checkmark" color={colors.success} />}
                title={p.title}
                subtitle={formatDate(p.date, i18n.language)}
                value={`−${formatMoney(p.amount, 'UZS')}`}
              />
            ))}
          </Card>
        </>
      )}
      <Muted center>{t('demo')}</Muted>
    </DarkScreen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.onDark, fontSize: 28, fontWeight: '900', letterSpacing: -0.6 },
  label: { color: colors.onDarkMuted, fontSize: 13, marginTop: 14 },
  total: { color: colors.onDark, fontSize: 40, fontWeight: '900', letterSpacing: -1 },
  overdue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#D23B2E40',
  },
  overdueText: { color: '#FFB4AB', fontSize: 13, fontWeight: '800' },
  homes: { gap: 8 },
});
