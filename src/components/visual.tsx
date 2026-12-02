import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { colors, gradients } from './theme';

/** Gradientli fon, bank kartasi uslubida bezak doiralari bilan. */
export function Hero({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient
      colors={gradients.hero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.hero, style]}
    >
      <View style={[styles.blob, styles.blobTop]} />
      <View style={[styles.blob, styles.blobBottom]} />
      {children}
    </LinearGradient>
  );
}

/**
 * Tepasi qorong'i gradient, pastki oq varaq: yangi dizaynning asosiy maketi.
 * "top" qorong'i qismga, "children" oq varaqqa tushadi.
 */
export function DarkScreen({ top, children }: { top: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  // Qorong'i fonda status paneli oq bo'lishi kerak, boshqa ekranga o'tganda qaytariladi.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.primaryDark }}
      contentContainerStyle={{ flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
    >
      <LinearGradient
        colors={gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.top, { paddingTop: insets.top + 14 }]}
      >
        <View style={[styles.blob, styles.blobTop]} />
        <View style={[styles.blob, styles.blobBottom]} />
        {top}
      </LinearGradient>
      <View style={styles.sheet}>{children}</View>
    </ScrollView>
  );
}

/** Halqa diagramma; markaziga istalgan matn qo'yiladi. */
export function Donut(props: {
  parts: { color: string; value: number }[];
  size?: number;
  stroke?: number;
  children?: ReactNode;
}) {
  const { size = 168, stroke = 18 } = props;
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const parts = props.parts.filter((p) => p.value > 0);
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  const gap = parts.length > 1 ? 3 : 0;
  let offset = 0;

  return (
    <View style={{ width: size, height: size, alignSelf: 'center' }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.border}
          strokeWidth={stroke}
          fill="none"
        />
        {parts.map((p, i) => {
          const arc = (p.value / total) * length;
          const start = offset;
          offset += arc;
          return (
            <Circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={p.color}
              strokeWidth={stroke}
              strokeDasharray={`${Math.max(0, arc - gap)} ${length}`}
              strokeDashoffset={-start}
              fill="none"
            />
          );
        })}
      </Svg>
      <View style={styles.center}>{props.children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 20, paddingBottom: 56, overflow: 'hidden', gap: 6 },
  sheet: {
    flex: 1,
    backgroundColor: colors.bg,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -30,
    padding: 16,
    gap: 14,
    paddingBottom: 36,
  },
  hero: { borderRadius: 28, padding: 22, gap: 6, overflow: 'hidden' },
  blob: { position: 'absolute', borderRadius: 999, backgroundColor: '#B6F26B1A' },
  blobTop: { width: 190, height: 190, top: -90, right: -50 },
  blobBottom: { width: 140, height: 140, bottom: -80, left: -30 },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
