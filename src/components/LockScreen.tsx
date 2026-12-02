import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { verifyPin } from '../services/pin';
import { Logo } from './Logo';
import { PinPad } from './PinPad';
import { gradients } from './theme';
import { colors } from './ui';

/** Ketma-ket shuncha xatodan keyin kutish kerak. */
const MAX_TRIES = 5;
const WAIT_SECONDS = 30;

/** Qorong'i gradient fon: qulf ekrani va PIN o'zgartirish uchun umumiy maket. */
export function PinFrame(props: { title: string; hint?: string; children: ReactNode; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={gradients.hero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.root, { paddingTop: insets.top + 40, paddingBottom: Math.max(insets.bottom, 20) + 12 }]}
    >
      <View style={[styles.blob, styles.blobTop]} />
      <View style={[styles.blob, styles.blobBottom]} />
      <View style={styles.head}>
        <Logo size={64} />
        <Text style={styles.title}>{props.title}</Text>
        <Text style={styles.hint}>{props.hint ?? ' '}</Text>
      </View>
      {props.children}
      <View style={styles.footer}>{props.footer}</View>
    </LinearGradient>
  );
}

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { t } = useTranslation();
  const tries = useRef(0);
  const [wait, setWait] = useState(0);
  const [wrong, setWrong] = useState(false);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const hint = wait > 0 ? t('pinWait', { seconds: wait }) : wrong ? t('pinWrong') : t('pinEnter');

  return (
    <PinFrame title={t('pinWelcome')} hint={hint}>
      <PinPad
        disabled={wait > 0}
        error={wrong}
        onComplete={async (pin) => {
          if (await verifyPin(pin)) {
            tries.current = 0;
            onUnlock();
            return true;
          }
          setWrong(true);
          if (++tries.current >= MAX_TRIES) {
            tries.current = 0;
            setWait(WAIT_SECONDS);
          }
          return false;
        }}
      />
    </PinFrame>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  head: { alignItems: 'center', gap: 10 },
  title: { fontSize: 26, fontWeight: '800', color: colors.onDark, letterSpacing: -0.5, marginTop: 10 },
  hint: { fontSize: 15, color: colors.onDarkMuted, height: 22 },
  footer: { minHeight: 24, alignItems: 'center' },
  blob: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(196,245,97,0.07)' },
  blobTop: { width: 300, height: 300, top: -110, right: -90 },
  blobBottom: { width: 260, height: 260, bottom: -100, left: -90 },
});
