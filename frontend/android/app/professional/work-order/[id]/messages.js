import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import {
  ActionButton,
  EmptyState,
  PreviewNotice,
  RouteFallback,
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
  const [messageIsError, setMessageIsError] = useState(false);
  const messages = Array.isArray(workOrder?.messages) ? workOrder.messages : [];

  function sendMessage() {
    const result = appendWorkOrderPreviewMessage(
      workOrder,
      draft,
      `${workOrder?.id}-M${(workOrder?.messages?.length || 0) + 1}-${Date.now()}`,
      new Date().toISOString(),
    );
    if (!result.ok) {
      setMessage(result.error);
      setMessageIsError(true);
      return;
    }

    setWorkOrders((current) => current.map((item) => (
      item.id === result.workOrder.id ? result.workOrder : item
    )));
    setDraft('');
    setMessageIsError(false);
    setMessage('Message added to this preview only; the customer was not notified.');
  }

  if (!workOrder) {
    return (
      <RouteFallback
        title="Conversation not found"
        message="This work-order conversation is not available in the current preview."
        href="/professional/work-orders"
        actionLabel="Back to work orders"
      />
    );
  }

  return (
    <Screen>
      <Link href={{ pathname: '/professional/work-order/[id]', params: { id: workOrder.id } }} asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Work order</Text>
        </Pressable>
      </Link>
      <ScreenTitle
        title={`Message ${workOrder.customer.split(' ')[0]}`}
        subtitle={`${workOrder.id} · ${workOrder.title}`}
      />
      <PreviewNotice>
        This thread is scoped to this sample work order. The preview does not verify account ownership, deliver messages, or persist them; a live service must authorize access.
      </PreviewNotice>
      <View style={styles.messages}>
        {messages.length ? messages.map((item) => {
          const own = item.sender === 'professional';
          const senderLabel = own
            ? 'You'
            : item.sender === 'customer' ? `${workOrder.customer} · sample` : 'Other participant';
          return (
            <Surface
              key={item.id}
              style={[styles.messageCard, own && { backgroundColor: theme.surfaceMuted }]}
            >
              <Text style={[styles.sender, { color: own ? theme.primary : theme.text }]}>
                {senderLabel}
              </Text>
              <Text style={[styles.body, { color: theme.text }]}>{item.body}</Text>
            </Surface>
          );
        }) : (
          <EmptyState
            title="No messages yet"
            description="A customer message will appear here when available."
          />
        )}
      </View>
      <View style={styles.compose}>
        <Text style={[styles.inputLabel, { color: theme.text }]}>Message customer</Text>
        <TextInput
          accessibilityLabel="Message customer about work order"
          maxLength={1000}
          multiline
          onChangeText={(value) => {
            setDraft(value);
            setMessage('');
            setMessageIsError(false);
          }}
          placeholder="Write an update"
          placeholderTextColor={theme.textMuted}
          textAlignVertical="top"
          value={draft}
          style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
        />
        <ActionButton onPress={sendMessage}>Add preview message</ActionButton>
      </View>
      {message ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.feedback, { color: messageIsError ? theme.danger : theme.primary }]}
        >
          {message}
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 44,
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
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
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
