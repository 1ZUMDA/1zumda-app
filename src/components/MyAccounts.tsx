import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { formatNumber, parseAmount } from '../domain/money';
import type { Account, CardNetwork } from '../domain/types';
import { sendCurrency, useStore } from '../store/useStore';
import {
  Button,
  Card,
  Chips,
  colors,
  Field,
  IconButton,
  ListItem,
  Muted,
  Notice,
  SectionTitle,
} from './ui';

const NETWORKS: CardNetwork[] = ['Mir', 'Visa', 'Mastercard', 'Uzcard', 'Humo'];

/** O'z kartalarim. Balans demo: haqiqiy ilovada bank API'sidan keladi. */
export function MyAccounts() {
  const { t } = useTranslation();
  const state = useStore();
  const currency = sendCurrency(state);
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState('');
  const [last4, setLast4] = useState('');
  const [balance, setBalance] = useState('');
  const [network, setNetwork] = useState<CardNetwork>('Mir');
  const [invalid, setInvalid] = useState(false);
  const [draft, setDraft] = useState<{ id: string; text: string } | null>(null);

  function add() {
    const value = parseAmount(balance || '0');
    if (!label.trim() || !/^\d{4}$/.test(last4) || value === null) return setInvalid(true);
    state.addAccount({ label: label.trim(), last4, network, balance: value });
    setLabel('');
    setLast4('');
    setBalance('');
    setInvalid(false);
    setAdding(false);
  }

  const confirmRemove = (account: Account) =>
    Alert.alert(t('removeQuestion'), `${account.label} •••• ${account.last4}`, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('remove'), style: 'destructive', onPress: () => state.removeAccount(account.id) },
    ]);

  return (
    <>
      <SectionTitle title={t('myCards')} />
      {state.accounts.map((a) => (
        <Card key={a.id}>
          <ListItem
            title={a.label}
            subtitle={`${a.network} •••• ${a.last4}`}
            right={
              <IconButton
                name="trash-outline"
                label={t('remove')}
                color={colors.danger}
                onPress={() => confirmRemove(a)}
              />
            }
          />
          <Field
            label={`${t('balanceLabel')} (${currency})`}
            value={draft?.id === a.id ? draft.text : formatNumber(a.balance)}
            keyboardType="decimal-pad"
            selectTextOnFocus
            onChangeText={(text) => {
              setDraft({ id: a.id, text });
              const value = parseAmount(text || '0');
              if (value !== null) state.setBalance(a.id, value);
            }}
            onBlur={() => setDraft(null)}
          />
        </Card>
      ))}
      {adding ? (
        <Card>
          <Field label={t('accountName')} value={label} onChangeText={setLabel} />
          <Field
            label={t('last4')}
            value={last4}
            onChangeText={setLast4}
            keyboardType="number-pad"
            maxLength={4}
          />
          <Field
            label={`${t('balanceLabel')} (${currency})`}
            value={balance}
            onChangeText={setBalance}
            keyboardType="decimal-pad"
          />
          <Chips
            options={NETWORKS.map((n) => ({ value: n, label: n }))}
            value={network}
            onChange={setNetwork}
          />
          <Muted>{t('balanceHint')}</Muted>
          {invalid && <Notice tone="error" text={t('badCard')} />}
          <Button title={t('save')} onPress={add} />
        </Card>
      ) : (
        <Button icon="add" title={t('addAccount')} kind="secondary" onPress={() => setAdding(true)} />
      )}
      <SectionTitle title={t('recipientCards')} />
    </>
  );
}
