import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { utilityMeta } from '../components/theme';
import { Button, Card, colors, Field, Icon, IconCircle, Muted, Notice, Screen } from '../components/ui';
import { UTILITY_KINDS } from '../domain/home';
import type { Utility, UtilityKind } from '../domain/types';
import { gov } from '../services/gov';
import { newId, useStore } from '../store/useStore';

const VALID = /^\d{5,12}$/;

export default function AddHome() {
  const { t } = useTranslation();
  const addHome = useStore((s) => s.addHome);
  const [name, setName] = useState(t('defaultHome'));
  const [address, setAddress] = useState('');
  const [accounts, setAccounts] = useState<Partial<Record<UtilityKind, string>>>({});
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);

  const chosen = UTILITY_KINDS.filter((k) => accounts[k] !== undefined);
  const clean = (kind: UtilityKind) => (accounts[kind] ?? '').replace(/\s/g, '');

  const toggle = (kind: UtilityKind) =>
    setAccounts((a) => {
      const next = { ...a };
      if (next[kind] === undefined) next[kind] = '';
      else delete next[kind];
      return next;
    });

  async function save() {
    if (saving.current) return;
    if (!name.trim() || chosen.length === 0 || chosen.some((k) => !VALID.test(clean(k)))) {
      return setInvalid(true);
    }
    saving.current = true;
    setBusy(true);
    setInvalid(false);
    try {
      const now = new Date();
      const utilities: Utility[] = await Promise.all(
        chosen.map(async (kind) => ({
          id: newId(),
          kind,
          account: clean(kind),
          ...(await gov.lookupUtility(kind, clean(kind), now)),
        })),
      );
      addHome({ name: name.trim(), address: address.trim(), utilities });
      router.back();
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <Screen
      footer={
        <Button
          title={busy ? t('checking') : t('save')}
          icon="checkmark"
          disabled={busy}
          onPress={save}
        />
      }
    >
      <Card>
        <Field label={t('homeName')} value={name} onChangeText={setName} editable={!busy} />
        <Field label={t('homeAddress')} value={address} onChangeText={setAddress} editable={!busy} />
      </Card>

      <Text style={styles.heading}>{t('chooseUtilities')}</Text>
      {UTILITY_KINDS.map((kind) => {
        const on = accounts[kind] !== undefined;
        return (
          <Card key={kind}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              disabled={busy}
              onPress={() => toggle(kind)}
              style={styles.row}
            >
              <IconCircle name={utilityMeta[kind].icon} color={utilityMeta[kind].color} />
              <Text style={styles.name}>{t(`util_${kind}`)}</Text>
              <Icon
                name={on ? 'checkbox' : 'square-outline'}
                size={26}
                color={on ? colors.primary : colors.muted}
              />
            </Pressable>
            {on && (
              <Field
                label={t('accountNo')}
                value={accounts[kind]}
                keyboardType="number-pad"
                maxLength={14}
                editable={!busy}
                onChangeText={(text) => setAccounts((a) => ({ ...a, [kind]: text }))}
              />
            )}
          </Card>
        );
      })}
      {invalid && <Notice tone="error" text={t('badHome')} />}
      <Muted center>{t('accountHint')}</Muted>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  name: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
});
