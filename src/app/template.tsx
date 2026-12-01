import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import {
  Button,
  Card,
  Chips,
  colors,
  DistributionBar,
  Divider,
  Field,
  IconButton,
  ListItem,
  Muted,
  Notice,
  Screen,
  ShareIcon,
  shareMeta,
  useShareName,
} from '../components/ui';
import { allocate, FULL_PERCENT } from '../domain/allocation';
import { formatMoney, formatNumber, parseAmount } from '../domain/money';
import type { Relation, Share, ShareMode } from '../domain/types';
import { newId, sendCurrency, useStore } from '../store/useStore';

// Foiz ham pul kabi 2 xonagacha aniqlikda o'qiladi: "40" -> 4000 bazis punkt.
type Draft = Share & { text: string };
const STEP = 500; // 5%
const TO: Partial<Record<Share['kind'], Relation[]>> = {
  family: ['family', 'child'],
  parents: ['parents', 'father', 'mother'],
  other: ['other', 'relative'],
};

export default function Template() {
  const { t } = useTranslation();
  const shareName = useShareName();
  const state = useStore();
  const currency = sendCurrency(state);
  const [drafts, setDrafts] = useState<Draft[]>(() =>
    state.shares.map((s) => ({ ...s, text: formatNumber(s.value) })),
  );
  const [open, setOpen] = useState<string | null>(null);
  const [salaryText, setSalaryText] = useState(() =>
    state.salary ? formatNumber(state.salary) : '',
  );

  const valueOf = (d: Draft) => (d.kind === 'safe' ? 0 : parseAmount(d.text || '0'));
  const percent = drafts.reduce(
    (sum, d) => sum + (d.kind !== 'safe' && d.mode === 'percent' ? (valueOf(d) ?? 0) : 0),
    0,
  );
  const badInput = drafts.some((d) => valueOf(d) === null);
  const over = percent > FULL_PERCENT;
  const rest = Math.max(0, FULL_PERCENT - percent);

  const update = (id: string, patch: Partial<Draft>) =>
    setDrafts((list) => list.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const step = (d: Draft, delta: number) => {
    const next = Math.min(FULL_PERCENT, Math.max(0, (valueOf(d) ?? 0) + delta));
    update(d.id, { text: formatNumber(next) });
  };

  // Hali saqlanmagan o'zgarishlar bo'yicha har bir ulushning puli.
  const salary = parseAmount(salaryText) ?? 0;
  const preview = allocate(
    salary,
    drafts.map(({ text, ...share }) => ({ ...share, value: valueOf({ ...share, text }) ?? 0 })),
  );
  const amountOf = (id: string) => {
    const part = preview.ok ? preview.parts.find((p) => p.share.id === id) : undefined;
    return part ? formatMoney(part.amount, currency) : undefined;
  };

  function save() {
    if (badInput || over) return;
    if (salaryText.trim() === '' || salary > 0) state.setSalary(salary);
    state.setShares(drafts.map(({ text, ...share }) => ({ ...share, value: valueOf({ ...share, text })! })));
    router.back();
  }

  function add() {
    const share: Draft = {
      id: newId(),
      kind: 'other',
      name: '',
      mode: 'percent',
      value: 0,
      cardId: null,
      text: '0',
    };
    // Seyf har doim oxirida qoladi.
    setDrafts((list) => [...list.slice(0, -1), share, ...list.slice(-1)]);
    setOpen(share.id);
  }

  const summary = (d: Draft) => {
    if (d.kind === 'safe') return `${formatNumber(rest)}%`;
    const value = valueOf(d);
    if (value === null) return '?';
    return d.mode === 'percent' ? `${formatNumber(value)}%` : formatMoney(value, currency);
  };

  const cardLabel = (d: Draft) => {
    if (d.kind === 'self') return t('stays');
    const card = state.cards.find((c) => c.id === d.cardId);
    return card ? `${card.label} •••• ${card.last4}` : t('noCard');
  };

  return (
    <Screen
      footer={<Button title={t('save')} onPress={save} disabled={badInput || over} />}
    >
      <Card>
        <Field
          label={`${t('salaryLabel')} (${currency})`}
          value={salaryText}
          placeholder="0"
          keyboardType="decimal-pad"
          onChangeText={setSalaryText}
        />
      </Card>
      <Card>
        <View style={styles.totalRow}>
          <Muted>{t('allocated')}</Muted>
          <Text style={[styles.total, over && { color: colors.danger }]}>
            {formatNumber(percent)}%
          </Text>
        </View>
        <DistributionBar
          parts={drafts.map((d) => ({
            color: shareMeta[d.kind].color,
            value: d.kind === 'safe' ? rest : d.mode === 'percent' ? (valueOf(d) ?? 0) : 0,
          }))}
        />
        <Muted>{t('restToSafe', { value: formatNumber(rest) })}</Muted>
      </Card>
      {over && <Notice tone="error" text={t('err_percentOver')} />}
      {badInput && <Notice tone="error" text={t('badValue')} />}

      {drafts.map((d) => {
        const expanded = open === d.id;
        return (
          <Card key={d.id}>
            <ListItem
              left={<ShareIcon kind={d.kind} />}
              title={shareName(d)}
              subtitle={cardLabel(d)}
              value={summary(d)}
              caption={d.mode === 'fixed' && d.kind !== 'safe' ? undefined : amountOf(d.id)}
              onPress={() => setOpen(expanded ? null : d.id)}
              right={
                <IconButton
                  name={expanded ? 'chevron-up' : 'chevron-down'}
                  label={`${t('edit')} ${shareName(d)}`}
                  onPress={() => setOpen(expanded ? null : d.id)}
                />
              }
            />
            {d.kind !== 'safe' && d.mode === 'percent' && (
              <View style={styles.stepper}>
                <IconButton name="remove" label={`-5% ${shareName(d)}`} onPress={() => step(d, -STEP)} />
                <View style={styles.track}>
                  <View
                    style={{
                      width: `${Math.min(100, (valueOf(d) ?? 0) / 100)}%`,
                      height: '100%',
                      backgroundColor: shareMeta[d.kind].color,
                    }}
                  />
                </View>
                <IconButton name="add" label={`+5% ${shareName(d)}`} onPress={() => step(d, STEP)} />
              </View>
            )}

            {expanded && (
              <>
                <Divider />
                <Field
                  label={t('shareName')}
                  value={d.name}
                  placeholder={t(`kind_${d.kind}`)}
                  onChangeText={(name) => update(d.id, { name })}
                />
                {d.kind !== 'safe' && (
                  <>
                    <Chips<ShareMode>
                      options={[
                        { value: 'percent', label: t('percent') },
                        { value: 'fixed', label: t('fixed', { currency }) },
                      ]}
                      value={d.mode}
                      onChange={(mode) => mode !== d.mode && update(d.id, { mode, text: '0' })}
                    />
                    <Field
                      label={d.mode === 'percent' ? t('percent') : t('fixed', { currency })}
                      value={d.text}
                      keyboardType="decimal-pad"
                      selectTextOnFocus
                      onChangeText={(text) => update(d.id, { text })}
                    />
                  </>
                )}
                {TO[d.kind] && (
                  <>
                    <Muted>{t('toWhom')}</Muted>
                    <Chips<Relation>
                      options={TO[d.kind]!.map((r) => ({ value: r, label: t(`rel_${r}`) }))}
                      value={d.to ?? TO[d.kind]![0]}
                      onChange={(to) => update(d.id, { to })}
                    />
                  </>
                )}
                {d.kind !== 'self' && (
                  <>
                    <Muted>{t('cards')}</Muted>
                    <Chips
                      options={[
                        { value: '', label: t('noCard') },
                        ...state.cards.map((c) => ({
                          value: c.id,
                          label: `${c.label} •${c.last4}`,
                        })),
                      ]}
                      value={d.cardId ?? ''}
                      onChange={(id) => update(d.id, { cardId: id || null })}
                    />
                    <Button
                      icon="card"
                      title={t('addCard')}
                      kind="secondary"
                      onPress={() => router.push('/cards')}
                    />
                  </>
                )}
                {d.kind === 'other' && (
                  <Button
                    icon="trash-outline"
                    title={t('remove')}
                    kind="danger"
                    onPress={() => setDrafts((list) => list.filter((x) => x.id !== d.id))}
                  />
                )}
              </>
            )}
          </Card>
        );
      })}
      <Button icon="add" title={t('addShare')} kind="secondary" onPress={add} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  total: { fontSize: 26, fontWeight: '800', color: colors.text },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
});
