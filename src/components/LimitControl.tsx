import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { formatMoney, formatNumber, parseAmount } from '../domain/money';
import { groupTotal, sentByRelation } from '../domain/recipient';
import type { Relation } from '../domain/types';
import { sendCurrency, useStore } from '../store/useStore';
import { Button, colors, Field, Muted } from './ui';

/**
 * Tanlangan odam uchun ixtiyoriy limit. Ota-komponent key={relation} berishi kerak,
 * shunda boshqa odam tanlanganda ochiq maydon yopiladi.
 */
export function LimitControl({ relation }: { relation: Relation }) {
  const { t } = useTranslation();
  const state = useStore();
  const currency = sendCurrency(state);
  const limit = state.limits[relation];
  const sent = groupTotal(
    sentByRelation(state.transfers, currency, state.payday, new Date()),
    relation,
  );
  /** null: maydon yopiq. */
  const [text, setText] = useState<string | null>(null);
  const over = !!limit && sent > limit;

  return (
    <View style={{ gap: 10 }}>
      <Muted>
        {t('monthSent', { name: t(`rel_${relation}`), sent: formatMoney(sent, currency) })}
      </Muted>

      {limit ? (
        <View style={{ gap: 6 }}>
          <View style={styles.track}>
            <View
              style={{
                width: `${Math.min(100, (sent / limit) * 100)}%`,
                height: '100%',
                backgroundColor: over ? colors.danger : colors.primary,
              }}
            />
          </View>
          <Text style={[styles.progress, over && { color: colors.danger }]}>
            {formatNumber(sent)} / {formatMoney(limit, currency)}
          </Text>
        </View>
      ) : null}

      {text === null ? (
        <Button
          icon={limit ? 'create-outline' : 'add'}
          title={limit ? t('changeLimit') : t('setLimit')}
          kind="secondary"
          onPress={() => setText(limit ? formatNumber(limit) : '')}
        />
      ) : (
        <>
          <Field
            label={`${t('limitLabel')} (${currency})`}
            value={text}
            keyboardType="decimal-pad"
            autoFocus
            selectTextOnFocus
            onChangeText={(next) => {
              setText(next);
              const value = next.trim() === '' ? 0 : parseAmount(next);
              // Bo'sh qoldirilsa limit olib tashlanadi.
              if (value !== null) state.setLimit(relation, value);
            }}
            onSubmitEditing={() => setText(null)}
          />
          <Button title={t('done')} kind="secondary" onPress={() => setText(null)} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: colors.border },
  progress: { fontSize: 14, fontWeight: '700', color: colors.text },
});
