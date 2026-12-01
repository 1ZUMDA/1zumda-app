import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { cycleState, planAfterSpending } from '../domain/budget';
import { formatMoney, formatNumber } from '../domain/money';
import { missingCards, quote } from '../domain/quote';
import { overLimits } from '../domain/recipient';
import { leavingAmount } from '../domain/wallet';
import { bank } from '../services/bank';
import { receiveCurrency, sendCurrency, useStore } from '../store/useStore';
import { BudgetWarning } from './BudgetWarning';
import { formatDate } from './format';
import { Button, Card, ListItem, Muted, Notice, SectionTitle, ShareIcon, useShareName } from './ui';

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

  return (
    <>
      <SectionTitle
        title={t('oneTap')}
        action={state.salary > 0 ? t('otherAmount') : undefined}
        onAction={() => openSplit()}
      />
      <Card>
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
            {items.map((item) => (
              <ListItem
                key={item.shareId}
                left={<ShareIcon kind={item.kind} size={32} />}
                title={shareName(item)}
                subtitle={item.kind === 'self' ? t('stays') : item.cardLabel || t('noCard')}
                value={formatMoney(item.amount, from)}
              />
            ))}
            {items.length > 0 && (
              <Muted>
                {t('totalFee')}:{' '}
                {formatMoney(
                  items.reduce((sum, i) => sum + i.fee, 0),
                  from,
                )}
              </Muted>
            )}
            {allocation.ok && allocation.prepaid + allocation.extra > 0 && (
              <Notice
                text={t('prepaidNote', {
                  amount: formatMoney(allocation.prepaid + allocation.extra, from),
                })}
              />
            )}
            {state.salary > 0 && <BudgetWarning plan={allocation} currency={from} />}
            {failed && <Notice tone="error" text={t('failed')} />}
            {blocked ? (
              <>
                <Notice tone="error" text={t('checkFirst')} />
                <Button title={t('check')} kind="secondary" onPress={() => openSplit(state.salary)} />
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
          </>
        )}
      </Card>
    </>
  );
}
