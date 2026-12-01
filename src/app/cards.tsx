import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, Text, View } from 'react-native';

import {
  Button,
  Card,
  Chips,
  colors,
  Field,
  Icon,
  IconButton,
  Muted,
  Notice,
  Screen,
} from '../components/ui';
import { MyAccounts } from '../components/MyAccounts';
import type { Card as BankCard, CardNetwork } from '../domain/types';
import { useStore } from '../store/useStore';

const NETWORK_COLOR: Record<CardNetwork, string> = {
  Uzcard: '#1D4E89',
  Humo: '#8A5A12',
  Visa: '#28306B',
  Mastercard: '#7A2E2E',
  Mir: '#155E3B',
};
const NETWORKS = Object.keys(NETWORK_COLOR) as CardNetwork[];

export default function Cards() {
  const { t } = useTranslation();
  const { cards, addCard, removeCard } = useStore();
  const [adding, setAdding] = useState(cards.length === 0);
  const [label, setLabel] = useState('');
  const [last4, setLast4] = useState('');
  const [network, setNetwork] = useState<CardNetwork>('Uzcard');
  const [invalid, setInvalid] = useState(false);

  function add() {
    if (!label.trim() || !/^\d{4}$/.test(last4)) return setInvalid(true);
    addCard({ label: label.trim(), last4, network });
    setLabel('');
    setLast4('');
    setInvalid(false);
    setAdding(false);
  }

  const confirmRemove = (card: BankCard) =>
    Alert.alert(t('removeQuestion'), `${card.label} •••• ${card.last4}`, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('remove'), style: 'destructive', onPress: () => removeCard(card.id) },
    ]);

  return (
    <Screen>
      <MyAccounts />
      {cards.map((card) => (
        <View
          key={card.id}
          style={[styles.plastic, { backgroundColor: NETWORK_COLOR[card.network] }]}
        >
          <View style={styles.between}>
            <Text style={styles.network}>{card.network}</Text>
            <IconButton
              name="trash-outline"
              label={t('remove')}
              color={colors.danger}
              onPress={() => confirmRemove(card)}
            />
          </View>
          <Text style={styles.number}>•••• •••• •••• {card.last4}</Text>
          <View style={styles.between}>
            <Text style={styles.holder}>{card.label}</Text>
            <Icon name="card" color={colors.onDark} />
          </View>
        </View>
      ))}

      {adding ? (
        <Card>
          <Field label={t('cardLabel')} value={label} onChangeText={setLabel} />
          <Field
            label={t('last4')}
            value={last4}
            onChangeText={setLast4}
            keyboardType="number-pad"
            maxLength={4}
          />
          <Chips
            options={NETWORKS.map((n) => ({ value: n, label: n }))}
            value={network}
            onChange={setNetwork}
          />
          <Muted>{t('cardHint')}</Muted>
          {invalid && <Notice tone="error" text={t('badCard')} />}
          <Button title={t('save')} onPress={add} />
        </Card>
      ) : (
        <Button icon="add" title={t('addCard')} kind="secondary" onPress={() => setAdding(true)} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  plastic: { borderRadius: 20, padding: 18, gap: 18 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  network: { color: colors.onDark, fontWeight: '800', fontSize: 18 },
  number: { color: colors.onDark, fontSize: 20, letterSpacing: 2 },
  holder: { color: colors.onDark, fontWeight: '600' },
});
