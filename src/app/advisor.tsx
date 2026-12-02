import { LinearGradient } from 'expo-linear-gradient';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { gradients } from '../components/theme';
import { colors, Icon } from '../components/ui';
import { advisorContext } from '../domain/advisor';
import { AdvisorFailure, askAdvisor, type ChatMessage } from '../services/advisor';
import { sendCurrency, useStore } from '../store/useStore';

const SUGGESTIONS = ['advisorQ1', 'advisorQ2', 'advisorQ3'] as const;

export default function Advisor() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const state = useStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = useRef<FlatList<ChatMessage>>(null);

  const ask = async (history: ChatMessage[]) => {
    setBusy(true);
    setError(null);
    try {
      const context = advisorContext(
        {
          currency: sendCurrency(state),
          payday: state.payday,
          salary: state.salary,
          accounts: state.accounts,
          txs: state.txs,
          transfers: state.transfers,
          homes: state.homes,
          taxes: state.taxes,
          goals: state.goals,
          limits: state.limits,
        },
        new Date(),
      );
      const reply = await askAdvisor({ messages: history, context, language: i18n.language });
      setMessages([...history, { role: 'assistant', content: reply }]);
    } catch (e) {
      setError(t(`advisorErr_${e instanceof AdvisorFailure ? e.reason : 'server'}`));
    } finally {
      setBusy(false);
    }
  };

  const send = (content: string) => {
    const value = content.trim();
    if (!value || busy) return;
    const history: ChatMessage[] = [...messages, { role: 'user', content: value.slice(0, 1500) }];
    setMessages(history);
    setText('');
    ask(history);
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior="padding" keyboardVerticalOffset={0}>
      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
        ListHeaderComponent={
          messages.length === 0 ? (
            <View style={styles.intro}>
              <LinearGradient colors={gradients.hero} style={styles.avatarBig}>
                <Icon name="sparkles" size={34} color={colors.accent} />
              </LinearGradient>
              <Text style={styles.introTitle}>{t('advisorTitle')}</Text>
              <Text style={styles.introText}>{t('advisorIntro')}</Text>
              {SUGGESTIONS.map((q) => (
                <Pressable key={q} style={styles.chip} onPress={() => send(t(q))}>
                  <Text style={styles.chipText}>{t(q)}</Text>
                </Pressable>
              ))}
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <View style={[styles.row, item.role === 'user' && styles.rowUser]}>
            <View style={[styles.bubble, item.role === 'user' ? styles.bubbleUser : styles.bubbleBot]}>
              <Text style={[styles.msg, item.role === 'user' && styles.msgUser]} selectable>
                {item.content}
              </Text>
            </View>
          </View>
        )}
        ListFooterComponent={
          <>
            {busy ? (
              <View style={[styles.row]}>
                <View style={[styles.bubble, styles.bubbleBot, styles.typing]}>
                  <ActivityIndicator color={colors.primary} />
                  <Text style={styles.typingText}>{t('advisorThinking')}</Text>
                </View>
              </View>
            ) : null}
            {error ? (
              <Pressable style={styles.error} onPress={() => ask(messages)}>
                <Icon name="refresh" size={18} color={colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </Pressable>
            ) : null}
          </>
        }
      />
      <Text style={styles.disclaimer}>{t('advisorDisclaimer')}</Text>
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder={t('advisorPlaceholder')}
          placeholderTextColor={colors.muted}
          multiline
          maxLength={1500}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('advisorSend')}
          disabled={busy || !text.trim()}
          onPress={() => send(text)}
          style={[styles.sendBtn, (busy || !text.trim()) && { opacity: 0.4 }]}
        >
          <Icon name="arrow-up" size={22} color={colors.accent} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  list: { padding: 16, gap: 10, flexGrow: 1 },
  intro: { alignItems: 'center', gap: 10, paddingVertical: 20 },
  avatarBig: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  introTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  introText: { fontSize: 15, lineHeight: 22, color: colors.muted, textAlign: 'center', marginBottom: 6 },
  chip: {
    alignSelf: 'stretch',
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  chipText: { fontSize: 15, fontWeight: '600', color: colors.ink },
  row: { flexDirection: 'row' },
  rowUser: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '86%', paddingVertical: 11, paddingHorizontal: 14, borderRadius: 20 },
  bubbleBot: { backgroundColor: colors.card, borderBottomLeftRadius: 6, borderWidth: 1, borderColor: colors.border },
  bubbleUser: { backgroundColor: colors.ink, borderBottomRightRadius: 6 },
  msg: { fontSize: 16, lineHeight: 23, color: colors.text },
  msgUser: { color: colors.onDark },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  typingText: { color: colors.muted, fontSize: 14 },
  error: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: 14,
    padding: 12,
  },
  errorText: { flex: 1, color: colors.danger, fontSize: 14, fontWeight: '600' },
  disclaimer: { fontSize: 11, color: colors.muted, textAlign: 'center', paddingHorizontal: 16, paddingBottom: 4 },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 12, paddingTop: 6 },
  input: {
    flex: 1,
    maxHeight: 120,
    backgroundColor: colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 16,
    color: colors.text,
  },
  sendBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
});
