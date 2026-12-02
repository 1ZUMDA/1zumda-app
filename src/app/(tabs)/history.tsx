import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { formatDate } from '../../components/format';
import {
  Card,
  colors,
  Divider,
  Empty,
  IconButton,
  IconCircle,
  ListItem,
  Screen,
  Segmented,
  ShareIcon,
  useShareName,
} from '../../components/ui';
import { formatMoney } from '../../domain/money';
import type { Tx } from '../../domain/types';
import { useStore } from '../../store/useStore';

type Tab = 'operations' | 'transfers';

export default function History() {
  const { t, i18n } = useTranslation();
  const shareName = useShareName();
  const { transfers, txs, removeTx } = useStore();
  const [tab, setTab] = useState<Tab>('transfers');

  const confirmRemove = (tx: Tx) =>
    Alert.alert(t('removeQuestion'), `${tx.title} · ${formatMoney(tx.amount, tx.currency)}`, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('remove'), style: 'destructive', onPress: () => removeTx(tx.id) },
    ]);

  return (
    <Screen>
      <Segmented<Tab>
        options={[
          { value: 'transfers', label: t('transfers') },
          { value: 'operations', label: t('operations') },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'transfers' &&
        (transfers.length === 0 ? (
          <Empty icon="paper-plane" text={t('noHistory')} />
        ) : (
          transfers.map((transfer) => (
            <Card key={transfer.id}>
              <ListItem
                left={<IconCircle name="paper-plane" color={colors.primary} />}
                title={formatDate(transfer.date, i18n.language)}
                value={formatMoney(
                  transfer.total -
                    transfer.items
                      .filter((i) => i.kind === 'self')
                      .reduce((sum, i) => sum + i.amount, 0),
                  transfer.currency,
                )}
                caption={t('sent')}
              />
              <Divider />
              {transfer.items.map((item) => (
                <ListItem
                  key={item.shareId}
                  left={<ShareIcon kind={item.kind} size={32} />}
                  title={item.relation ? t(`rel_${item.relation}`) : shareName(item)}
                  subtitle={item.cardLabel || undefined}
                  value={formatMoney(item.received, item.receiveCurrency)}
                />
              ))}
            </Card>
          ))
        ))}

      {tab === 'operations' &&
        (txs.length === 0 ? (
          <Empty icon="receipt" text={t('noHistory')} />
        ) : (
          <Card>
            {txs.map((tx) => {
              const income = tx.type === 'income';
              return (
                <ListItem
                  key={tx.id}
                  left={
                    <IconCircle
                      name={income ? 'arrow-down' : 'arrow-up'}
                      color={income ? colors.success : colors.danger}
                    />
                  }
                  title={income ? t('salaryTx') : tx.title}
                  subtitle={formatDate(tx.date, i18n.language)}
                  value={`${income ? '+' : '−'}${formatMoney(tx.amount, tx.currency)}`}
                  valueColor={income ? colors.success : colors.text}
                  right={
                    income || tx.bill ? undefined : (
                      <IconButton
                        name="trash-outline"
                        label={t('remove')}
                        color={colors.danger}
                        onPress={() => confirmRemove(tx)}
                      />
                    )
                  }
                />
              );
            })}
          </Card>
        ))}
    </Screen>
  );
}
