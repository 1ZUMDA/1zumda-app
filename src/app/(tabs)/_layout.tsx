import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, Icon, type IconName } from '../../components/ui';
import { useStore } from '../../store/useStore';

const icon = (name: IconName, outline: IconName) =>
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return (
      <View
        style={{
          width: 52,
          height: 30,
          borderRadius: 15,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: focused ? colors.primarySoft : 'transparent',
        }}
      >
        <Icon name={focused ? name : outline} size={21} color={color as string} />
      </View>
    );
  };

export default function TabsLayout() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const onboarded = useStore((s) => s.onboarded);

  if (!onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          borderTopWidth: 0,
          backgroundColor: colors.card,
          height: 68 + insets.bottom,
          paddingTop: 8,
          boxShadow: '0px -4px 20px rgba(6, 48, 44, 0.08)',
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.bg },
        headerTitleStyle: { fontWeight: '800', fontSize: 22, color: colors.text },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t('home'), headerShown: false, tabBarIcon: icon('home', 'home-outline') }}
      />
      <Tabs.Screen
        name="analytics"
        options={{ title: t('analytics'), tabBarIcon: icon('pie-chart', 'pie-chart-outline') }}
      />
      <Tabs.Screen name="history" options={{ title: t('history'), tabBarIcon: icon('receipt', 'receipt-outline') }} />
      <Tabs.Screen
        name="settings"
        options={{ title: t('settings'), tabBarIcon: icon('settings', 'settings-outline') }}
      />
    </Tabs>
  );
}
