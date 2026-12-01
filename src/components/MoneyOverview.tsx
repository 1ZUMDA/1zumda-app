import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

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
} from './ui';

const openCards = () => router.push('/cards');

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
            <ListItem
              title={t('onMyCards')}
              value={formatMoney(total, from)}
              valueColor={total < 0 ? colors.danger : undefined}
            />
            {state.accounts.map((a) => (
              <ListItem
                key={a.id}
                left={<IconCircle name="card" color={colors.primary} size={32} />}
                title={a.label}
                subtitle={`${a.network} •••• ${a.last4}`}
                value={formatMoney(a.balance, from)}
                valueColor={a.balance < 0 ? colors.danger : undefined}
              />
            ))}
          </>
        )}
        <Divider />
        <ListItem
          left={<IconCircle name="wallet" color={shareMeta.self.color} size={32} />}
          title={t('onHand')}
          subtitle={hand === null ? t('onHandHint') : undefined}
          value={hand === null ? '—' : formatMoney(hand, from)}
          valueColor={hand !== null && hand < 0 ? colors.danger : undefined}
        />
        <ListItem
          left={<IconCircle name="lock-closed" color={shareMeta.safe.color} size={32} />}
          title={t('inSafe')}
          value={formatMoney(safeTotal(state.transfers, to), to)}
        />
      </Card>

      {received.length > 0 && (
        <>
          <SectionTitle title={t('receivedTitle')} />
          <Card>
            {received.map(({ key, item, total: sum }) => (
              <ListItem
                key={key}
                left={<ShareIcon kind={item.kind} size={32} />}
                title={item.relation ? t(`rel_${item.relation}`) : shareName(item)}
                subtitle={item.cardLabel}
                value={formatMoney(sum, to)}
              />
            ))}
            <Muted>{t('receivedHint')}</Muted>
          </Card>
        </>
      )}
    </>
  );
}
