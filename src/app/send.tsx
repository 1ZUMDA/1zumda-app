import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { relationMeta } from '../components/theme';
import {
  AmountInput,
  Button,
  Card,
  Chips,
  colors,
  DistributionBar,
  Divider,
  Field,
  Icon,
  IconCircle,
  ListItem,
  Muted,
  Notice,
  Screen,
  ShareIcon,
  shareMeta,
  useShareName,
} from '../components/ui';
import { AccountPicker } from '../components/AccountPicker';
import { BudgetWarning } from '../components/BudgetWarning';
import { cycleState, planAfterSpending } from '../domain/budget';
import { formatMoney, formatNumber, MINOR, parseAmount } from '../domain/money';
import { missingCards, quote, quoteSingle } from '../domain/quote';
import { groupTotal, maskCard, maskPhone, overLimits, sentByRelation } from '../domain/recipient';
import type { Relation, Transfer, TransferItem } from '../domain/types';
import { bank } from '../services/bank';
import { convert, UZS_PER_UNIT } from '../services/rates';
import { leavingAmount } from '../domain/wallet';
import { receiveCurrency, sendCurrency, useStore } from '../store/useStore';

type Mode = 'one' | 'split';
type Method = 'card' | 'phone' | 'saved';

const RELATIONS = Object.keys(relationMeta) as Relation[];

export default function Send() {
  const { t } = useTranslation();
  const shareName = useShareName();
  const state = useStore();
  const from = sendCurrency(state);
  const to = receiveCurrency(state);
  const params = useLocalSearchParams<{ mode?: string; amount?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode === 'split' ? 'split' : 'one');
  const [method, setMethod] = useState<Method>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [savedId, setSavedId] = useState('');
  const [relation, setRelation] = useState<Relation | ''>('');
  const [limitText, setLimitText] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [input, setInput] = useState(params.amount ?? '');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<Transfer | null>(null);
  // Ikki marta bosilganda pul ikki marta ketmasligi uchun.
  const sending = useRef(false);

  const split = mode === 'split';
  const total = parseAmount(input) ?? 0;
  const money = (value: number) => formatMoney(value, from);

  const saved = state.cards.find((c) => c.id === savedId);
  const typed = method === 'card' ? cardNumber : phone;
  const destination =
    method === 'saved'
      ? saved && `${saved.label} •••• ${saved.last4}`
      : method === 'card'
        ? maskCard(cardNumber)
        : maskPhone(phone);

  const now = new Date();
  const cycle = cycleState(state.txs, state.transfers, from, state.payday, now);
  const allocation = planAfterSpending(total, state.shares, cycle.spent, cycle.prepaid);
  const single =
    destination && relation ? quoteSingle(relation, destination, total, from, to) : null;
  const items = split
    ? allocation.ok
      ? quote(allocation.parts, from, to, state.cards)
      : []
    : single
      ? [single]
      : [];
  const noCard = split ? missingCards(items) : [];
  const ready = items.length > 0 && noCard.length === 0;
  const totalFee = items.reduce((sum, i) => sum + i.fee, 0);

  // Limit ogohlantiradi, lekin yuborishni to'xtatmaydi. Raqam to'liq bo'lmasa ham ko'rsatiladi.
  const planned = split
    ? items
    : relation
      ? [quoteSingle(relation, '', total, from, to)].filter((i) => i !== null)
      : [];
  const exceeded = overLimits(planned, state.transfers, state.limits, from, state.payday, now);
  const monthSent = relation
    ? groupTotal(sentByRelation(state.transfers, from, state.payday, now), relation)
    : 0;
  const limit = relation ? state.limits[relation] : undefined;

  // Bittalab yuborishning shu davr ulushlariga ta'siri (oylik taqsimlanmagan bo'lsa).
  const item = planned[0];
  const singlePlan =
    !split && item && !cycle.split && state.salary > 0
      ? planAfterSpending(state.salary, state.shares, cycle.spent, {
          ...cycle.prepaid,
          [item.kind]: (cycle.prepaid[item.kind] ?? 0) + item.amount,
        })
      : null;
  const repeat = split && !!cycle.split;

  // Ogohlantiriladi, lekin yuborish mumkin.
  const plan = split ? allocation : singlePlan;
  const account =
    state.accounts.find((a) => a.id === state.payFromId) ?? state.accounts[0];
  const leaving = leavingAmount({ items: planned });
  const noMoney = !!account && leaving > account.balance;
  const warn = noMoney || exceeded.length > 0 || repeat || (!!plan && plan.ok && plan.over > 0);

  const foreignRate = formatNumber(Math.round(UZS_PER_UNIT[state.foreign] * MINOR));
  // Tez tanlash summalari: 100 / 500 / 1000 USD ga teng, yaxlitlangan.
  const quick = [100, 500, 1000].map((usd) => {
    const value = convert(usd * MINOR, 'USD', from) / MINOR;
    const step = 10 ** Math.max(0, Math.floor(Math.log10(value)) - 1);
    return String(Math.round(value / step) * step);
  });

  async function confirm() {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setFailed(false);
    try {
      const transfer = await bank.sendBatch(
        split
          ? {
              currency: from,
              total: items.reduce((sum, i) => sum + i.amount, 0),
              items,
              spent: allocation.ok ? allocation.covered : 0,
              prepaid: allocation.ok ? allocation.prepaid : 0,
              extra: allocation.ok ? allocation.extra : 0,
            }
          : { currency: from, total, items },
      );
      state.addTransfer(transfer, split);
      setDone(transfer);
    } catch {
      setFailed(true);
      sending.current = false;
    } finally {
      setBusy(false);
    }
  }

  const itemName = (item: TransferItem) =>
    item.relation ? t(`rel_${item.relation}`) : shareName(item);

  const row = (item: TransferItem, editable = false) => {
    const stays = item.kind === 'self';
    return (
      <ListItem
        left={<ShareIcon kind={item.kind} />}
        title={itemName(item)}
        subtitle={stays ? t('stays') : item.cardLabel || t('noCard')}
        value={formatMoney(item.received, item.receiveCurrency)}
        caption={stays ? undefined : money(item.amount)}
        onPress={
          editable && !stays && !busy
            ? () => setEditing(editing === item.shareId ? null : item.shareId)
            : undefined
        }
      />
    );
  };

  if (done) {
    const kept = done.items.filter((i) => i.kind === 'self').reduce((s, i) => s + i.amount, 0);
    return (
      <Screen footer={<Button title={t('done')} onPress={() => router.back()} />}>
        <View style={styles.success}>
          <View style={styles.check}>
            <Icon name="checkmark" size={44} color={colors.onDark} />
          </View>
          <Text style={styles.successTitle}>
            {done.items[0]?.relation ? t('sentTitle') : t('sentOk')}
          </Text>
          <Text style={styles.successAmount}>
            {formatMoney(done.total - kept, done.currency)}
          </Text>
          {kept > 0 && (
            <Muted>{t('keptOwn', { amount: formatMoney(kept, done.currency) })}</Muted>
          )}
        </View>
        <Card>
          {done.items.map((item) => (
            <View key={item.shareId}>{row(item)}</View>
          ))}
        </Card>
        <Muted center>{t('demo')}</Muted>
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <Button
          icon={warn ? 'warning' : 'paper-plane'}
          title={
            busy ? t('sending') : warn ? t('sendAnyway') : t('confirm')
          }
          onPress={confirm}
          disabled={busy || !ready}
        />
      }
    >
      <Chips<Mode>
        options={[
          { value: 'one', label: t('modeOne') },
          { value: 'split', label: t('modeSplit') },
        ]}
        value={mode}
        onChange={(m) => !busy && setMode(m)}
      />

      {!split && (
        <>
          <Card>
            <Muted>{t('recipient')}</Muted>
            <Chips<Method>
              options={[
                { value: 'card', label: t('byCard') },
                { value: 'phone', label: t('byPhone') },
                { value: 'saved', label: t('bySaved') },
              ]}
              value={method}
              onChange={(m) => !busy && setMethod(m)}
            />
            {method === 'card' && (
              <Field
                label={t('byCard')}
                value={cardNumber}
                placeholder="8600 0000 0000 0000"
                keyboardType="number-pad"
                maxLength={23}
                editable={!busy}
                onChangeText={(text) =>
                  setCardNumber(
                    text
                      .replace(/\D/g, '')
                      .replace(/(.{4})(?=.)/g, '$1 '),
                  )
                }
              />
            )}
            {method === 'phone' && (
              <Field
                label={t('byPhone')}
                value={phone}
                placeholder="+998 90 123 45 67"
                keyboardType="phone-pad"
                maxLength={20}
                editable={!busy}
                onChangeText={setPhone}
              />
            )}
            {method === 'saved' ? (
              <Chips
                options={state.cards.map((c) => ({ value: c.id, label: `${c.label} •${c.last4}` }))}
                value={savedId}
                onChange={(id) => !busy && setSavedId(id)}
              />
            ) : (
              <>
                {typed.replace(/\D/g, '').length >= 9 && !destination && (
                  <Notice tone="error" text={t('badRecipient')} />
                )}
                <Muted>{t('numberHint')}</Muted>
              </>
            )}
          </Card>

          <Card>
            <Muted>{t('toWhom')}</Muted>
            <Chips<Relation | ''>
              options={RELATIONS.map((r) => ({ value: r, label: t(`rel_${r}`) }))}
              value={relation}
              onChange={(r) => {
                if (busy) return;
                setRelation(r);
                setLimitText(null);
              }}
            />
            {relation !== '' && (
              <>
                <Divider />
                <ListItem
                  left={
                    <IconCircle
                      name={relationMeta[relation].icon}
                      color={relationMeta[relation].color}
                    />
                  }
                  title={t('monthSent', { name: t(`rel_${relation}`), sent: money(monthSent) })}
                  subtitle={limit ? t('ofLimit', { limit: money(limit) }) : t('noLimitSet')}
                />
                <Field
                  label={t('monthLimit', { currency: from })}
                  value={limitText ?? (limit ? formatNumber(limit) : '')}
                  placeholder={t('noLimitSet')}
                  keyboardType="decimal-pad"
                  onChangeText={(text) => {
                    setLimitText(text);
                    const value = text.trim() === '' ? 0 : parseAmount(text);
                    if (value !== null) state.setLimit(relation, value);
                  }}
                />
              </>
            )}
          </Card>
        </>
      )}

      <AmountInput
        label={split ? t('salaryLabel') : t('sendAmount')}
        currency={from}
        value={input}
        onChangeText={setInput}
        editable={!busy}
      />
      <Chips
        options={quick.map((v) => ({ value: v, label: formatNumber(Number(v) * MINOR) }))}
        value={input}
        onChange={(v) => !busy && setInput(v)}
      />
      <Muted center>{t('rate', { from: state.foreign, value: foreignRate, to: 'UZS' })}</Muted>

      <AccountPicker amount={leaving} />

      {exceeded.map((e) => (
        <Notice
          key={e.relation}
          tone="error"
          text={t('overLimit', {
            name: t(`rel_${e.relation}`),
            limit: money(e.limit),
            over: money(e.over),
          })}
        />
      ))}
      {repeat && <Notice tone="error" text={t('repeatWarning')} />}
      {split && total > 0 && cycle.spent > 0 && (
        <Notice text={t('afterSpending', { amount: money(cycle.spent) })} />
      )}
      {split && allocation.ok && allocation.prepaid + allocation.extra > 0 && (
        <Notice
          text={t('prepaidNote', { amount: money(allocation.prepaid + allocation.extra) })}
        />
      )}
      {!split && item && (
        <Notice
          text={t(
            !cycle.split && state.shares.some((s) => s.kind === item.kind)
              ? 'fromShare'
              : 'fromOwn',
          )}
        />
      )}
      {total > 0 && plan && <BudgetWarning plan={plan} currency={from} />}
      {split && !allocation.ok && input !== '' && (
        <Notice tone="error" text={t(`err_${allocation.error}`)} />
      )}
      {noCard.length > 0 && (
        <>
          <Notice tone="error" text={t('err_card', { names: noCard.map(shareName).join(', ') })} />
          <Button title={t('template')} kind="secondary" onPress={() => router.push('/template')} />
        </>
      )}
      {failed && <Notice tone="error" text={t('failed')} />}

      {items.length > 0 ? (
        <Card>
          {split && (
            <>
              <DistributionBar
                parts={items.map((i) => ({ color: shareMeta[i.kind].color, value: i.amount }))}
              />
              <Muted>{t('changeCard')}</Muted>
            </>
          )}
          {items.map((item) => (
            <View key={item.shareId} style={{ gap: 8 }}>
              {row(item, split)}
              {split && editing === item.shareId && (
                <Chips
                  options={state.cards.map((c) => ({
                    value: c.id,
                    label: `${c.label} •${c.last4}`,
                  }))}
                  value={state.shares.find((s) => s.id === item.shareId)?.cardId ?? ''}
                  onChange={(id) => {
                    if (busy) return;
                    // Tanlov shablonda saqlanadi: keyingi oy qayta tanlash shart emas.
                    state.setShares(
                      state.shares.map((s) => (s.id === item.shareId ? { ...s, cardId: id } : s)),
                    );
                    setEditing(null);
                  }}
                />
              )}
            </View>
          ))}
          <Divider />
          <View style={styles.feeRow}>
            <Muted>{t('totalFee')}</Muted>
            <Text style={styles.fee}>{money(totalFee)}</Text>
          </View>
        </Card>
      ) : (
        <Notice text={t(split ? 'sendHint' : 'pickRecipient')} />
      )}
      <Muted center>{t('demo')}</Muted>
    </Screen>
  );
}

const styles = StyleSheet.create({
  feeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  fee: { fontWeight: '700', color: colors.text },
  success: { alignItems: 'center', gap: 8, paddingVertical: 20 },
  check: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  successAmount: { fontSize: 18, color: colors.muted },
});
