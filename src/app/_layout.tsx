import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, AppState, StyleSheet, View } from 'react-native';

import { LockScreen } from '../components/LockScreen';
import { useLock } from '../store/useLock';

import { colors } from '../components/theme';
import i18n from '../i18n';
import { useStore } from '../store/useStore';

export default function RootLayout() {
  const { t } = useTranslation();
  const language = useStore((s) => s.language);
  const onboarded = useStore((s) => s.onboarded);
  const locked = useLock((s) => s.locked);
  const [ready, setReady] = useState(() => useStore.persist.hasHydrated());

  useEffect(() => {
    const unsubscribe = useStore.persist.onFinishHydration(() => setReady(true));
    if (useStore.persist.hasHydrated()) setReady(true);
    return unsubscribe;
  }, []);

  useEffect(() => {
    i18n.changeLanguage(language);
  }, [language]);

  // Ilova fonga o'tganda qulflanadi: qayta kirishda PIN so'raladi.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') useLock.getState().lock();
    });
    return () => sub.remove();
  }, []);

  // Birinchi kirishda (onboarding) PIN hali yo'q, qulf kerak emas.
  useEffect(() => {
    if (ready && !onboarded) useLock.getState().unlock();
  }, [ready, onboarded]);

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.ink,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.bg },
          headerTitleStyle: { fontWeight: '700', color: colors.text },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: t('home') }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="send" options={{ title: t('sendShort') }} />
        <Stack.Screen name="template" options={{ title: t('template') }} />
        <Stack.Screen name="cards" options={{ title: t('cards') }} />
        <Stack.Screen name="goals" options={{ title: t('goalsTitle') }} />
        <Stack.Screen name="add-goal" options={{ title: t('addGoal') }} />
        <Stack.Screen name="goal" options={{ title: t('goalsTitle') }} />
        <Stack.Screen name="add-home" options={{ title: t('addHome') }} />
        <Stack.Screen name="pay" options={{ title: t('payTitle') }} />
        <Stack.Screen name="expense" options={{ title: t('addExpense') }} />
        <Stack.Screen name="pin" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="advisor" options={{ title: t('advisorTitle') }} />
      </Stack>
      {locked && onboarded ? (
        <View style={StyleSheet.absoluteFill}>
          <StatusBar style="light" />
          <LockScreen onUnlock={() => useLock.getState().unlock()} />
        </View>
      ) : null}
    </>
  );
}
