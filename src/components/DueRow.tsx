import { StyleSheet, Text, View } from 'react-native';

import { formatMoney } from '../domain/money';
import { useDueText } from './dueText';
import { colors, IconCircle, ListItem, StatusPill, type IconName } from './ui';

const AMOUNT_COLOR = { paid: colors.muted, ok: colors.text, soon: colors.warn, overdue: colors.danger };

/** Kommunal yoki soliq qatori: summa muddatga qarab rangga bo'yaladi (qizil = muddati o'tgan). */
export function DueRow(props: {
  icon: IconName;
  color: string;
  title: string;
  subtitle?: string;
  due: number;
  dueDate: string;
  onPress?: () => void;
}) {
  const describe = useDueText();
  const { status, text, date } = describe({ due: props.due, dueDate: props.dueDate });
  return (
    <ListItem
      left={<IconCircle name={props.icon} color={status === 'overdue' ? colors.danger : props.color} />}
      title={props.title}
      subtitle={props.subtitle ? `${props.subtitle} · ${date}` : date}
      onPress={status === 'paid' ? undefined : props.onPress}
      right={
        <View style={styles.right}>
          {props.due > 0 ? (
            <Text style={[styles.amount, { color: AMOUNT_COLOR[status] }]}>
              {formatMoney(props.due, 'UZS')}
            </Text>
          ) : null}
          <StatusPill tone={status} text={text} />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  right: { alignItems: 'flex-end', gap: 4 },
  amount: { fontSize: 15, fontWeight: '800' },
});
