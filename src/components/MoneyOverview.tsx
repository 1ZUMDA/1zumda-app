import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { formatMoney } from '../domain/money';
import { onHand, safeTotal } from '../domain/wallet';
import { receiveCurrency, sendCurrency, useStore } from '../store/useStore';
import {
  Button,
  Card,
  colors,
  IconCircle,
  ListItem,
  Muted,
  SectionTitle,
  shareMeta,
  type IconName,
} from './ui';

const openCards = () => router.push('/cards');

function Tile(props: {
  icon: IconName;
  color: string;
  label: string;
  value: string;
  hint?: string;
  danger?: boolean;
}) {
  return (
    <Card style={styles.tile}>
      <IconCircle name={props.icon} color={props.color} size={36} />
      <View style={{ gap: 2 }}>
        <Muted>{props.label}</Muted>
        <Text
          style={[styles.tileValue, props.danger && { color: colors.danger }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {props.value}
        </Text>
        {props.hint ? <Muted>{props.hint}</Muted> : null}
      </View>
    </Card>
  );
}

/** Kartalarim, qo'limda qolgan va seyfdagi pul. */
export function MoneyOverview() {
  const { t } = useTranslation();
  const state = useStore();
  const from = sendCurrency(state);
  const to = receiveCurrency(state);
  const hand = onHand(state.salary, state.txs, state.transfers, from, state.payday, new Date());

  return (
    <>
      <SectionTitle title={t('myMoney')} action={t('edit')} onAction={openCards} />
      <Card>
        {state.accounts.length === 0 ? (
          <>
            <Muted>{t('noAccounts')}</Muted>
            <Button icon="add" title={t('addAccount')} kind="secondary" onPress={openCards} />
          </>
        ) : (
          state.accounts.map((a) => (
            <ListItem
              key={a.id}
              left={<IconCircle name="card" color={colors.primary} size={40} />}
              title={a.label}
              subtitle={`${a.network} •••• ${a.last4}`}
              value={formatMoney(a.balance, from)}
              valueColor={a.balance < 0 ? colors.danger : undefined}
            />
          ))
        )}
      </Card>

      <View style={styles.tiles}>
        <Tile
          icon="wallet"
          color={shareMeta.self.color}
          label={t('onHand')}
          value={hand === null ? '—' : formatMoney(hand, from)}
          hint={hand === null ? t('onHandHint') : undefined}
          danger={hand !== null && hand < 0}
        />
        <Tile
          icon="lock-closed"
          color={shareMeta.safe.color}
          label={t('inSafe')}
          value={formatMoney(safeTotal(state.transfers, to), to)}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1, gap: 12 },
  tileValue: { fontSize: 18, fontWeight: '800', color: colors.text },
});
