import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Share, ShareKind } from '../domain/types';
import { colors, gradients, shareMeta } from './theme';

export { colors, shareMeta };

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon(props: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={props.name} size={props.size ?? 20} color={props.color ?? colors.text} />;
}

export function IconCircle(props: { name: IconName; color: string; size?: number }) {
  const size = props.size ?? 40;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        // 8 xonali hex: rangning och foni.
        backgroundColor: `${props.color}1F`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={props.name} size={size * 0.5} color={props.color} />
    </View>
  );
}

export function ShareIcon({ kind, size }: { kind: ShareKind; size?: number }) {
  return <IconCircle name={shareMeta[kind].icon} color={shareMeta[kind].color} size={size} />;
}

/** footer ekranning pastida mahkam turadi (asosiy tugma uchun). */
export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>{footer}</View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle(props: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.section}>{props.title}</Text>
      {props.action ? (
        <Pressable accessibilityRole="button" onPress={props.onAction} hitSlop={10}>
          <Text style={styles.link}>{props.action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Muted({ children, center }: { children: ReactNode; center?: boolean }) {
  return <Text style={[styles.muted, center && { textAlign: 'center' }]}>{children}</Text>;
}

export function Notice({
  text,
  tone = 'info',
}: {
  text: string;
  tone?: 'info' | 'error' | 'warn';
}) {
  const error = tone === 'error';
  const warn = tone === 'warn';
  const color = error ? colors.danger : warn ? colors.warn : colors.primary;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.notice,
        { backgroundColor: error ? colors.dangerSoft : warn ? colors.warnSoft : colors.primarySoft },
      ]}
    >
      <Icon
        name={error ? 'alert-circle' : warn ? 'warning' : 'information-circle'}
        color={color}
      />
      <Text style={{ flex: 1, color, fontSize: 13 }}>{text}</Text>
    </View>
  );
}

export function ListItem(props: {
  left?: ReactNode;
  title: string;
  subtitle?: string;
  value?: string;
  valueColor?: string;
  caption?: string;
  right?: ReactNode;
  onPress?: () => void;
}) {
  return (
    <Pressable
      disabled={!props.onPress}
      onPress={props.onPress}
      accessibilityRole={props.onPress ? 'button' : undefined}
      style={({ pressed }) => [styles.item, pressed && { opacity: 0.6 }]}
    >
      {props.left}
      <View style={styles.itemBody}>
        <Text style={styles.itemTitle} numberOfLines={1}>
          {props.title}
        </Text>
        {props.subtitle ? (
          <Text style={styles.muted} numberOfLines={1}>
            {props.subtitle}
          </Text>
        ) : null}
      </View>
      {props.value || props.caption ? (
        <View style={{ alignItems: 'flex-end' }}>
          {props.value ? (
            <Text style={[styles.itemValue, props.valueColor ? { color: props.valueColor } : null]}>
              {props.value}
            </Text>
          ) : null}
          {props.caption ? <Text style={styles.muted}>{props.caption}</Text> : null}
        </View>
      ) : null}
      {props.right}
    </Pressable>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

export function DistributionBar({ parts }: { parts: { color: string; value: number }[] }) {
  return (
    <View style={styles.bar}>
      {parts
        .filter((p) => p.value > 0)
        .map((p, i) => (
          <View key={i} style={{ flex: p.value, backgroundColor: p.color }} />
        ))}
    </View>
  );
}

export function Button(props: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  icon?: IconName;
  disabled?: boolean;
}) {
  const { title, onPress, kind = 'primary', icon, disabled } = props;
  const color =
    kind === 'primary' ? colors.ink : kind === 'danger' ? colors.danger : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        kind === 'secondary' && { backgroundColor: colors.primarySoft },
        kind === 'danger' && { backgroundColor: colors.dangerSoft },
        pressed && { opacity: 0.75 },
        disabled && { opacity: 0.4 },
      ]}
    >
      {kind === 'primary' ? (
        <LinearGradient
          colors={gradients.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {icon ? <Icon name={icon} color={color} /> : null}
      <Text style={[styles.buttonText, { color }]}>{title}</Text>
    </Pressable>
  );
}

export function IconButton(props: {
  name: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      disabled={props.disabled}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconButton,
        (pressed || props.disabled) && { opacity: 0.4 },
      ]}
    >
      <Icon name={props.name} color={props.color ?? colors.primary} />
    </Pressable>
  );
}

export function Field({ label, ...input }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.muted}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={styles.input}
        placeholderTextColor={colors.muted}
        {...input}
      />
    </View>
  );
}

export function AmountInput(
  props: { label: string; currency: string } & Omit<TextInputProps, 'style'>,
) {
  const { label, currency, ...input } = props;
  return (
    <Card style={{ alignItems: 'center' }}>
      <Muted>{label}</Muted>
      <View style={styles.amountRow}>
        <TextInput
          accessibilityLabel={label}
          style={styles.amount}
          placeholder="0"
          placeholderTextColor={colors.border}
          keyboardType="decimal-pad"
          {...input}
        />
        <Text style={styles.amountCurrency}>{currency}</Text>
      </View>
    </Card>
  );
}

export function Chips<T extends string>(props: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.chips}>
      {props.options.map((o) => {
        const active = o.value === props.value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => props.onChange(o.value)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={{ color: active ? colors.onDark : colors.text, fontWeight: '600' }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Ikki-uch bo'limni almashtirgich (iOS uslubida). */
export function Segmented<T extends string>(props: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {props.options.map((o) => {
        const active = o.value === props.value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => props.onChange(o.value)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text
              numberOfLines={1}
              style={{ fontWeight: '700', color: active ? colors.onDark : colors.muted }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** To'lov holati belgisi: yashil, sariq yoki qizil. */
export function StatusPill({
  tone,
  text,
}: {
  tone: 'ok' | 'soon' | 'overdue' | 'paid';
  text: string;
}) {
  const palette = {
    paid: [colors.primarySoft, colors.success],
    ok: [colors.border, colors.muted],
    soon: [colors.warnSoft, colors.warn],
    overdue: [colors.dangerSoft, colors.danger],
  }[tone];
  return (
    <View style={[styles.pill, { backgroundColor: palette[0] }]}>
      <Text style={{ color: palette[1], fontSize: 12, fontWeight: '800' }}>{text}</Text>
    </View>
  );
}

export function Empty({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.empty}>
      <IconCircle name={icon} color={colors.primary} size={64} />
      <Muted center>{text}</Muted>
    </View>
  );
}

export function useShareName() {
  const { t } = useTranslation();
  return (share: Pick<Share, 'kind' | 'name'>) => share.name.trim() || t(`kind_${share.kind}`);
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  footer: { paddingHorizontal: 16, paddingTop: 12, gap: 8, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 18,
    gap: 14,
    boxShadow: '0px 6px 24px rgba(7, 18, 11, 0.07)',
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingHorizontal: 4,
  },
  section: { fontSize: 18, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  link: { fontSize: 14, fontWeight: '600', color: colors.primary },
  muted: { fontSize: 13, color: colors.muted },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, padding: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  itemBody: { flex: 1, gap: 2 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  itemValue: { fontSize: 15, fontWeight: '700', color: colors.text },
  divider: { height: 1, backgroundColor: colors.border },
  bar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    gap: 2,
    backgroundColor: colors.border,
  },
  button: {
    flexDirection: 'row',
    gap: 8,
    minHeight: 56,
    borderRadius: 999,
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  buttonText: { fontWeight: '700', fontSize: 16 },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 50,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.card,
  },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  amount: {
    fontSize: 44,
    fontWeight: '800',
    color: colors.text,
    minWidth: 80,
    maxWidth: 240,
    textAlign: 'center',
    padding: 0,
  },
  amountCurrency: { fontSize: 18, fontWeight: '700', color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
    borderRadius: 999,
    backgroundColor: colors.card,
  },
  segment: { flex: 1, minHeight: 42, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: colors.ink },
  pill: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 32, paddingHorizontal: 24 },
});
