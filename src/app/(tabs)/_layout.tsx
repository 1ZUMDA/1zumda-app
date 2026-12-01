import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import type { ColorValue } from 'react-native';

import { colors, Icon, type IconName } from '../../components/ui';
import { useStore } from '../../store/useStore';

const icon = (name: IconName) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Icon name={name} size={22} color={color as string} />;
  };

export default function TabsLayout() {
  const { t } = useTranslation();
  const onboarded = useStore((s) => s.onboarded);

  if (!onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { borderTopColor: colors.border, backgroundColor: colors.card },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.bg },
        headerTitleStyle: { fontWeight: '800', fontSize: 22, color: colors.text },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('home'), tabBarIcon: icon('home') }} />
      <Tabs.Screen
        name="analytics"
        options={{ title: t('analytics'), tabBarIcon: icon('stats-chart') }}
      />
      <Tabs.Screen name="history" options={{ title: t('history'), tabBarIcon: icon('receipt') }} />
      <Tabs.Screen
        name="settings"
        options={{ title: t('settings'), tabBarIcon: icon('settings') }}
      />
    </Tabs>
  );
}
