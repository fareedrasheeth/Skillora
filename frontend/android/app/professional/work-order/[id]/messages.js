import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../../src/features/professional/ProfessionalContext.js';
import { appendWorkOrderPreviewMessage } from '../../../../src/features/professional/workOrders.js';

export default function ProfessionalWorkOrderMessagesScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const { workOrders, setWorkOrders } = useProfessionalProfile();
  const workOrder = typeof id === 'string'
    ? workOrders.find((item) => item.id === id)
    : undefined;
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');

  function sendMessage() {
    const result = appendWorkOrderPreviewMessage(
      workOrder,
      draft,
      `${workOrder?.id}-M${(workOrder?.messages.length || 0) + 1}-${Date.now()}`,
      new Date().toISOString(),
    );
    if (!result.ok) {
      setMessage(result.error);
      return;
    }

    setWorkOrders((current) => current.map((item) => (
      item.id === result.workOrder.id ? result.workOrder : item
    )));
    setDraft('');
    setMessage('Message added to this preview only; the customer was not notified.');
  }

  if (!workOrder) {
    return (
      <Screen>
        <ScreenTitle title="Conversation not found" />
        <Surface>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            This work-order conversation is not available in the current preview.
          </Text>
        </Surface>
      </Screen>
    );
  }

  return (
    <Screen>
      <Link href={{ pathname: '/professional/work-order/[id]', params: { id: workOrder.id } }} asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Work order</Text>
        </Pressable>
      </Link>
      <ScreenTitle title={`Message ${workOrder.customer.split(' ')[0]}`} subtitle={workOrder.title} />
      <PreviewNotice>
        Preview conversation only. Messages are not delivered to the customer and are not persisted.
      </PreviewNotice>
      <View style={styles.messages}>
        {workOrder.messages.map((item) => {
          const own = item.sender === 'professional';
          return (
            <Surface
              key={item.id}
              style={[styles.messageCard, own && { backgroundColor: theme.surfaceMuted }]}
            >
              <Text style={[styles.sender, { color: own ? theme.primary : theme.text }]}>
                {own ? 'You' : `${workOrder.customer} · sample`}
              </Text>
              <Text style={[styles.body, { color: theme.text }]}>{item.body}</Text>
            </Surface>
          );
        })}
      </View>
      <View style={styles.compose}>
        <TextInput
          accessibilityLabel="Message customer about work order"
          maxLength={1000}
          multiline
          onChangeText={setDraft}
          placeholder="Write an update"
          placeholderTextColor={theme.textMuted}
          textAlignVertical="top"
          value={draft}
          style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
        />
        <ActionButton onPress={sendMessage}>Add preview message</ActionButton>
      </View>
      {message ? (
        <Text accessibilityLiveRegion="polite" style={[styles.feedback, { color: theme.primary }]}>
          {message}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 40,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  messages: {
    gap: 10,
    marginTop: 18,
  },
  messageCard: {
    gap: 7,
  },
  sender: {
    fontSize: 12,
    fontWeight: '800',
  },
  body: {
    fontSize: 13,
    lineHeight: 20,
  },
  compose: {
    gap: 11,
    marginTop: 20,
  },
  input: {
    minHeight: 105,
    paddingHorizontal: 13,
    paddingTop: 12,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 14,
  },
  feedback: {
    marginTop: 12,
    fontSize: 12,
    lineHeight: 18,
  },
});
