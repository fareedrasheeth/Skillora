import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { REALTIME_TOPICS, mapApiErrorToForm } from '@skillora/shared';
import {
  ActionButton,
  EmptyState,
  FeedbackMessage,
  PreviewNotice,
  RouteFallback,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../../src/features/professional/ProfessionalContext.js';

export default function ProfessionalWorkOrderMessagesScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const {
    isAuthenticated,
    realtime,
    workOrders,
    refreshWorkOrderMessages,
    sendWorkOrderMessage,
  } = useProfessionalProfile();
  const workOrder = typeof id === 'string'
    ? workOrders.find((item) => item.id === id)
    : undefined;
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(() => Boolean(isAuthenticated && workOrder));
  const [feedback, setFeedback] = useState({ message: '', tone: 'info' });
  const messages = Array.isArray(workOrder?.messages) ? workOrder.messages : [];

  const conversationId = workOrder?.conversationId || workOrder?.id || '';

  useEffect(() => {
    if (!isAuthenticated || !workOrder || !conversationId) {
      return undefined;
    }

    const controller = new AbortController();
    refreshWorkOrderMessages(workOrder, { signal: controller.signal })
      .then(() => {
        if (!controller.signal.aborted) {
          setLoadingMessages(false);
        }
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') {
          setFeedback({
            message: error?.message || 'Unable to load conversation history.',
            tone: 'danger',
          });
          setLoadingMessages(false);
        }
      });

    const unsubscribeMessage = realtime.subscribe(
      REALTIME_TOPICS.serviceChat(conversationId),
      () => {
        refreshWorkOrderMessages(workOrder).catch(() => {});
      },
    );
    const unsubscribeReconnect = realtime.onReconnect(() => {
      refreshWorkOrderMessages(workOrder).catch(() => {});
    });

    return () => {
      controller.abort();
      unsubscribeMessage();
      unsubscribeReconnect();
    };
  }, [conversationId, isAuthenticated, realtime, refreshWorkOrderMessages, workOrder]);

  async function handleSendMessage() {
    setSending(true);
    setFeedback({ message: '', tone: 'info' });
    try {
      const result = await sendWorkOrderMessage(workOrder, draft);
      if (!result.ok) {
        setFeedback({ message: result.error, tone: 'danger' });
        return;
      }
      setDraft('');
      setFeedback({
        message: result.mode === 'live'
          ? 'Message sent to customer.'
          : 'Message added to this preview only; the customer was not notified.',
        tone: result.mode === 'live' ? 'success' : 'info',
      });
    } catch (error) {
      const mapped = mapApiErrorToForm(error, ['body']);
      setFeedback({
        message: mapped.requestId ? `${mapped.formError} (Ref: ${mapped.requestId})` : mapped.formError,
        tone: 'danger',
      });
    } finally {
      setSending(false);
    }
  }

  if (!workOrder) {
    return (
      <RouteFallback
        title="Conversation not found"
        message="This work-order conversation is not available."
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
        {isAuthenticated
          ? 'Authorized work-order conversation. Messages are persisted and delivered to the customer.'
          : 'This thread is scoped to this sample work order. The preview does not verify account ownership, deliver messages, or persist them; a live service must authorize access.'}
      </PreviewNotice>

      {isAuthenticated && loadingMessages ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.body, { color: theme.textMuted }]}>Syncing messages...</Text>
        </View>
      ) : null}

      <View style={styles.messages}>
        {messages.length ? messages.map((item) => {
          const own = item.sender === 'professional';
          const senderLabel = own
            ? 'You'
            : item.sender === 'customer'
              ? (isAuthenticated ? workOrder.customer : `${workOrder.customer} · sample`)
              : 'Other participant';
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
          editable={!sending}
          maxLength={1000}
          multiline
          onChangeText={(value) => {
            setDraft(value);
            setFeedback({ message: '', tone: 'info' });
          }}
          placeholder="Write an update"
          placeholderTextColor={theme.textMuted}
          textAlignVertical="top"
          value={draft}
          style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
        />
        <ActionButton
          loading={sending}
          loadingLabel="Sending message..."
          onPress={handleSendMessage}
        >
          {isAuthenticated ? 'Send message' : 'Add preview message'}
        </ActionButton>
      </View>
      <FeedbackMessage message={feedback.message} tone={feedback.tone} />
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
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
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
});
