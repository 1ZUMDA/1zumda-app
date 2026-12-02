import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';

import { allocate, FULL_PERCENT } from '../domain/allocation';
import { cycleState, planAfterSpending } from '../domain/budget';
import { formatMoney, formatNumber } from '../domain/money';
import { missingCards, quote } from '../domain/quote';
import { overLimits } from '../domain/recipient';
import { leavingAmount } from '../domain/wallet';
import { bank } from '../services/bank';
import { receiveCurrency, sendCurrency, useStore } from '../store/useStore';
import { BudgetWarning } from './BudgetWarning';
import { formatDate } from './format';
import { Donut } from './visual';
import { Button, Card, colors, ListItem, Muted, Notice, SectionTitle, ShareIcon, shareMeta, useShareName } from './ui';

const openSplit = (amount = 0) =>
  router.push({
    pathname: '/send',
    params: { mode: 'split', amount: amount ? formatNumber(amount) : '' },
  });

/** Oxirgi oylik summasi va shablon bo'yicha bitta tugma bilan taqsimlash. */
export function QuickSplit() {
  const { t, i18n } = useTranslation();
  const shareName = useShareName();
  const state = useStore();
  const from = sendCurrency(state);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const sending = useRef(false);

  const now = new Date();
  const cycle = cycleState(state.txs, state.transfers, from, state.payday, now);
  const allocation = planAfterSpending(state.salary, state.shares, cycle.spent, cycle.prepaid);
  const items = allocation.ok
    ? quote(allocation.parts, from, receiveCurrency(state), state.cards)
    : [];
  const total = items.reduce((sum, i) => sum + i.amount, 0);
  const lacking = allocation.ok && allocation.over > 0;
  // Shu oylik davrida taqsimlangan bo'lsa, tasodifiy takrorni oldini olamiz.
  const last = cycle.split;
  const account =
    state.accounts.find((a) => a.id === state.payFromId) ?? state.accounts[0];
  const blocked =
    (!!account && leavingAmount({ items }) > account.balance) ||
    !allocation.ok ||
    items.length === 0 ||
    missingCards(items).length > 0 ||
    overLimits(items, state.transfers, state.limits, from, state.payday, now).length > 0;

  async function send() {
    if (sending.current || !allocation.ok) return;
    sending.current = true;
    setBusy(true);
    setFailed(false);
    try {
      state.addTransfer(
        await bank.sendBatch({
          currency: from,
          total,
          items,
          spent: allocation.covered,
          prepaid: allocation.prepaid,
          extra: allocation.extra,
        }),
        true,
      );
    } catch {
      setFailed(true);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  // Taqsimlashga tayyor bo'lsa haqiqatda ketadigan summalar, aks holda shablon.
  const ready = state.salary > 0 && !last && allocation.ok;
  const template = allocate(
    state.salary || FULL_PERCENT,
    state.salary ? state.shares : state.shares.map((s) => (s.mode === 'fixed' ? { ...s, value: 0 } : s)),
  );
  const shown = ready ? allocation.parts : template.ok ? template.parts : [];
  const amountOf = (id: string) => shown.find((p) => p.share.id === id)?.amount ?? 0;

  const rule = (share: (typeof state.shares)[number]) =>
    share.kind === 'safe'
      ? t('rest')
      : share.mode === 'percent'
        ? `${formatNumber(share.value)}%`
        : t('fixedShort');
  const cardOf = (id: string) => items.find((i) => i.shareId === id)?.cardLabel;

  return (
    <>
      <SectionTitle
        title={t('oneTap')}
        action={t('edit')}
        onAction={() => router.push('/template')}
      />
      <Card>
        <Donut parts={shown.map((p) => ({ color: shareMeta[p.share.kind].color, value: p.amount }))}>
          <Muted>{t('salaryTx')}</Muted>
          <Text style={styles.salary} numberOfLines={1} adjustsFontSizeToFit>
            {state.salary ? formatNumber(state.salary) : '—'}
          </Text>
          <Muted>{from}</Muted>
        </Donut>

        {state.shares.map((share) => (
          <ListItem
            key={share.id}
            left={<ShareIcon kind={share.kind} size={36} />}
            title={shareName(share)}
            subtitle={
              ready && share.kind !== 'self' && cardOf(share.id)
                ? `${rule(share)} · ${cardOf(share.id)}`
                : rule(share)
            }
            value={state.salary ? formatMoney(amountOf(share.id), from) : undefined}
          />
        ))}

        {state.salary === 0 ? (
          <>
            <Muted>{t('oneTapFirst')}</Muted>
            <Button icon="git-branch" title={t('modeSplit')} onPress={() => openSplit()} />
          </>
        ) : last ? (
          <>
            <Notice text={t('alreadySplit', { date: formatDate(last.date, i18n.language) })} />
            <Button title={t('splitAgain')} kind="secondary" onPress={() => openSplit()} />
          </>
        ) : (
          <>
            <Muted center>
              {t('commissionAndMargin')}: {formatMoney(items.reduce((sum, i) => sum + (i.margin ?? 0), 0), from)}
            </Muted>
            {allocation.ok && allocation.prepaid + allocation.extra > 0 && (
              <Notice
                text={t('prepaidNote', {
                  amount: formatMoney(allocation.prepaid + allocation.extra, from),
                })}
              />
            )}
            <BudgetWarning plan={allocation} currency={from} />
            {failed && <Notice tone="error" text={t('failed')} />}
            {blocked ? (
              <>
                <Notice tone="error" text={t('checkFirst')} />
                <Button
                  title={t('check')}
                  kind="secondary"
                  onPress={() => openSplit(state.salary)}
                />
              </>
            ) : (
              <Button
                icon={lacking ? 'warning' : 'flash'}
                title={
                  busy
                    ? t('sending')
                    : t(lacking ? 'sendAnywayAmount' : 'oneTapSend', {
                        amount: formatMoney(total, from),
                      })
                }
                disabled={busy}
                onPress={send}
              />
            )}
            <Button title={t('otherAmount')} kind="secondary" onPress={() => openSplit()} />
          </>
        )}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  salary: { fontSize: 24, fontWeight: '900', color: colors.text, maxWidth: 120 },
});
