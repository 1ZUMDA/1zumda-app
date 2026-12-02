import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Button,
  Chips,
  colors,
  Icon,
  IconCircle,
  ListItem,
  Muted,
  type IconName,
} from '../components/ui';
import { Hero } from '../components/visual';
import { useStore, type Language } from '../store/useStore';

export const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'uz', label: "O'zbekcha" },
  { value: 'ru', label: 'Русский' },
  { value: 'en', label: 'English' },
];

const FEATURES: { icon: IconName; key: string }[] = [
  { icon: 'git-branch', key: 'feature1' },
  { icon: 'eye', key: 'feature2' },
  { icon: 'stats-chart', key: 'feature3' },
];

export default function Onboarding() {
  const { t } = useTranslation();
  const language = useStore((s) => s.language);
  const setLanguage = useStore((s) => s.setLanguage);
  const finish = useStore((s) => s.finishOnboarding);

  return (
    <SafeAreaView style={styles.root}>
      <Chips options={LANGUAGES} value={language} onChange={setLanguage} />
      <View style={styles.body}>
        <Hero style={{ paddingVertical: 32, gap: 12 }}>
          <Icon name="paper-plane" size={44} color={colors.accent} />
          <Text style={styles.title}>{t('welcome')}</Text>
          <Text style={styles.text}>{t('welcomeText')}</Text>
        </Hero>
        {FEATURES.map((f) => (
          <ListItem
            key={f.key}
            left={<IconCircle name={f.icon} color={colors.primary} />}
            title={t(f.key)}
          />
        ))}
      </View>
      <Muted center>{t('demo')}</Muted>
      <Button
        title={t('start')}
        onPress={() => {
          finish();
          router.replace('/');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 12 },
  body: { flex: 1, justifyContent: 'center', gap: 16 },
  title: { fontSize: 30, fontWeight: '800', color: colors.onDark, letterSpacing: -0.6 },
  text: { fontSize: 15, lineHeight: 22, color: colors.onDarkMuted },
});
