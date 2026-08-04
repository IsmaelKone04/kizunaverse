import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks';
import type { ChatMessage } from '@/store';
import { shortName } from '@/utils';
import { RADIUS, SPACING } from '@/themes';
import { IconButton } from './Button';
import { EmptyState } from './EmptyState';
import { Txt } from './Txt';
import { Field } from './Field';

interface ChatPanelProps {
  messages: ChatMessage[];
  onSend: (text: string) => void;
  meId?: string | null;
}

/** Lightweight local LAN chat (spec §16 bonus — chat local). */
export function ChatPanel({ messages, onSend, meId }: ChatPanelProps) {
  const theme = useTheme();
  const [draft, setDraft] = useState('');
  const log = useRef<ScrollView>(null);

  // The panel is short (140 px): without this, every new message lands out of
  // sight and the reader has to scroll by hand to follow a live conversation.
  useEffect(() => {
    if (messages.length > 0) log.current?.scrollToEnd({ animated: true });
  }, [messages.length]);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    onSend(text);
    setDraft('');
  };

  return (
    <View style={styles.wrap}>
      <ScrollView
        ref={log}
        style={[styles.log, { borderColor: theme.colors.border }]}
        contentContainerStyle={styles.logContent}
      >
        {messages.length === 0 ? (
          <EmptyState compact icon="chatbubbles-outline" title="Lancez la discussion !" />
        ) : (
          messages.map((m) => (
            <Txt key={m.id} variant="caption">
              <Txt
                variant="caption"
                style={{
                  color: m.from === meId ? theme.colors.primary : theme.colors.accent,
                  fontWeight: '800',
                }}
              >
                {shortName(m.name, 10)}:{' '}
              </Txt>
              <Txt variant="caption" tone="default">
                {m.text}
              </Txt>
            </Txt>
          ))
        )}
      </ScrollView>
      <View style={styles.inputRow}>
        <View style={styles.field}>
          <Field value={draft} onChangeText={setDraft} placeholder="Message…" maxLength={160} />
        </View>
        <IconButton icon="send" label="Envoyer le message" onPress={send} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: SPACING.sm },
  log: {
    maxHeight: 140,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
  },
  logContent: { gap: 4 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACING.sm },
  field: { flex: 1 },
});
