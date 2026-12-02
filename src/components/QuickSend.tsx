import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { relationOf } from '../domain/recipient';
import type { Relation } from '../domain/types';
import { useStore } from '../store/useStore';
import { relationMeta } from './theme';
import { colors, Icon, SectionTitle } from './ui';

const DEFAULTS: Relation[] = ['family', 'parents', 'mother'];

/** "Tez yuborish": oxirgi oluvchilar doirachalari, bosilsa kimga ekani tanlangan holda ochiladi. */
export function QuickSend() {
  const { t } = useTranslation();
  const transfers = useStore((s) => s.transfers);
  const recent = transfers.flatMap((tr) => tr.items.map(relationOf)).filter((r) => !!r) as Relation[];
  const people = [...new Set([...recent, ...DEFAULTS])].slice(0, 5);

  return (
    <>
      <SectionTitle title={t('quickSend')} action={t('all')} onAction={() => router.push('/send')} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.strip}
        contentContainerStyle={styles.content}
      >
        {people.map((relation) => (
          <Pressable
            key={relation}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/send', params: { relation } })}
            style={({ pressed }) => [styles.person, pressed && { opacity: 0.6 }]}
          >
            <View style={[styles.avatar, { backgroundColor: `${relationMeta[relation].color}26` }]}>
              <Icon name={relationMeta[relation].icon} size={26} color={relationMeta[relation].color} />
            </View>
            <Text style={styles.name} numberOfLines={1}>
              {t(`rel_${relation}`)}
            </Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/send')}
          style={({ pressed }) => [styles.person, pressed && { opacity: 0.6 }]}
        >
          <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
            <Icon name="add" size={28} color={colors.ink} />
          </View>
          <Text style={styles.name}>{t('newRecipient')}</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  strip: { marginHorizontal: -16, flexGrow: 0 },
  content: { paddingHorizontal: 16, gap: 16 },
  person: { alignItems: 'center', gap: 6, width: 66 },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 12, fontWeight: '700', color: colors.text },
});
