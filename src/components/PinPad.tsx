import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';

import { colors, Icon } from './ui';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'] as const;

/**
 * 4 ta nuqta va raqamli klaviatura. onComplete rost qaytarsa kiritish tozalanadi
 * (muvaffaqiyat), yolg'on qaytarsa nuqtalar silkinadi va tozalanadi (xato).
 */
export function PinPad(props: {
  onComplete: (pin: string) => Promise<boolean> | boolean;
  disabled?: boolean;
  /** Tashqaridan xato ko'rsatish uchun (masalan, qulflangan paytda). */
  error?: boolean;
}) {
  const [pin, setPin] = useState('');
  const [bad, setBad] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;
  const busy = useRef(false);

  useEffect(() => {
    if (!bad) return;
    Vibration.vibrate(60);
    Animated.sequence(
      [14, -14, 10, -10, 5, 0].map((to) =>
        Animated.timing(shake, { toValue: to, duration: 55, useNativeDriver: true }),
      ),
    ).start(() => setBad(false));
  }, [bad, shake]);

  const press = (key: string) => {
    if (props.disabled || busy.current) return;
    if (key === 'back') return setPin((p) => p.slice(0, -1));
    if (pin.length >= 4) return;
    const next = pin + key;
    setPin(next);
    if (next.length < 4) return;
    busy.current = true;
    Promise.resolve(props.onComplete(next)).then((ok) => {
      busy.current = false;
      if (!ok) setBad(true);
      setTimeout(() => setPin(''), ok ? 0 : 180);
    });
  };

  const failed = bad || props.error;
  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.dots, { transform: [{ translateX: shake }] }]}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < pin.length && styles.dotFull,
              failed && i < pin.length && styles.dotBad,
            ]}
          />
        ))}
      </Animated.View>
      <View style={styles.grid}>
        {KEYS.map((key, i) =>
          key === '' ? (
            <View key={i} style={styles.key} />
          ) : (
            <Pressable
              key={i}
              onPress={() => press(key)}
              disabled={props.disabled}
              accessibilityRole="button"
              accessibilityLabel={key === 'back' ? 'Delete' : key}
              android_ripple={{ color: 'rgba(196,245,97,0.25)', borderless: true, radius: 38 }}
              style={({ pressed }) => [styles.key, key !== 'back' && styles.keyFill, pressed && styles.keyPressed]}
            >
              {key === 'back' ? (
                <Icon name="backspace-outline" size={28} color={colors.onDark} />
              ) : (
                <Text style={styles.keyText}>{key}</Text>
              )}
            </Pressable>
          ),
        )}
      </View>
    </View>
  );
}

const SIZE = 76;
const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 44 },
  dots: { flexDirection: 'row', gap: 22, height: 24, alignItems: 'center' },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: 'rgba(196,245,97,0.5)',
  },
  dotFull: { backgroundColor: colors.accent, borderColor: colors.accent },
  dotBad: { backgroundColor: '#FF6B5E', borderColor: '#FF6B5E' },
  grid: { width: SIZE * 3 + 40, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 },
  key: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  keyFill: { backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  keyPressed: { backgroundColor: 'rgba(196,245,97,0.28)' },
  keyText: { fontSize: 30, fontWeight: '600', color: colors.onDark },
});
