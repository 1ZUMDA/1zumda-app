import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatMoney } from '../domain/money';
import { onHand, receivedByCard, safeTotal } from '../domain/wallet';
import { receiveCurrency, sendCurrency, useStore } from '../store/useStore';
import {
  Button,
  Card,
  colors,
  Divider,
  IconCircle,
  ListItem,
  Muted,
  SectionTitle,
  ShareIcon,
  shareMeta,
  useShareName,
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

/** Bosh ekrandagi pullar: o'z kartalarim, qo'lda qolgan, seyf va oluvchilar. */
export function MoneyOverview() {
  const { t } = useTranslation();
  const shareName = useShareName();
  const state = useStore();
  const from = sendCurrency(state);
  const to = receiveCurrency(state);
  const total = state.accounts.reduce((sum, a) => sum + a.balance, 0);
  const hand = onHand(state.salary, state.txs, state.transfers, from, state.payday, new Date());
  const received = receivedByCard(state.transfers, to);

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
          <>
            <View>
              <Muted>{t('onMyCards')}</Muted>
              <Text style={[styles.total, total < 0 && { color: colors.danger }]}>
                {formatMoney(total, from)}
              </Text>
            </View>
            <Divider />
            {state.accounts.map((a) => (
              <ListItem
                key={a.id}
                left={<IconCircle name="card" color={colors.primary} size={36} />}
                title={a.label}
                subtitle={`${a.network} •••• ${a.last4}`}
                value={formatMoney(a.balance, from)}
                valueColor={a.balance < 0 ? colors.danger : undefined}
              />
            ))}
          </>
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

      {received.length > 0 && (
        <>
          <SectionTitle title={t('recipientsShort')} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.strip}
            contentContainerStyle={styles.stripContent}
          >
            {received.map(({ key, item, total: sum }) => (
              <Card key={key} style={styles.person}>
                <ShareIcon kind={item.kind} size={36} />
                <View style={{ gap: 2 }}>
                  <Text style={styles.personName} numberOfLines={1}>
                    {item.relation ? t(`rel_${item.relation}`) : shareName(item)}
                  </Text>
                  <Muted>{item.cardLabel.slice(-9)}</Muted>
                  <Text style={styles.personSum}>{formatMoney(sum, to)}</Text>
                </View>
              </Card>
            ))}
          </ScrollView>
          <Muted>{t('receivedHint')}</Muted>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  total: { fontSize: 28, fontWeight: '900', color: colors.text, letterSpacing: -0.6 },
  tiles: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1, gap: 12 },
  tileValue: { fontSize: 18, fontWeight: '800', color: colors.text },
  // Karta soyalari kesilmasligi uchun chetga chiqariladi.
  strip: { marginHorizontal: -16, flexGrow: 0 },
  stripContent: { paddingHorizontal: 16, paddingVertical: 4, gap: 12 },
  person: { width: 158, gap: 10, padding: 14 },
  personName: { fontSize: 14, fontWeight: '700', color: colors.text },
  personSum: { fontSize: 14, fontWeight: '800', color: colors.primary, marginTop: 4 },
});
