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
import {
  appendSupportPreviewReply,
  getSupportBookingContext,
  getSupportStatusLabel,
  submitSupportPreviewFeedback,
} from '../../../../src/features/professional/support.js';

function formatMessageTime(value) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export default function ProfessionalSupportTicketScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const {
    scheduleEvents,
    supportTickets,
    setSupportTickets,
  } = useProfessionalProfile();
  const ticket = typeof id === 'string'
    ? supportTickets.find((item) => item.id === id)
    : undefined;
  const relatedBooking = getSupportBookingContext(scheduleEvents, ticket?.bookingId);
  const [reply, setReply] = useState('');
  const [rating, setRating] = useState(null);
  const [comment, setComment] = useState('');
  const [message, setMessage] = useState('');
  const [messageIsError, setMessageIsError] = useState(false);

  if (!ticket) {
    return (
      <Screen>
        <ScreenTitle title="Ticket not found" />
        <Surface style={styles.stateCard}>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            This support ticket is not available in the current preview session.
          </Text>
          <ActionButton href="/professional/support">Back to help centre</ActionButton>
        </Surface>
      </Screen>
    );
  }

  const canReply = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_USER', 'REOPENED']
    .includes(ticket.status);
  const canRate = ['RESOLVED', 'CLOSED'].includes(ticket.status);

  function updateTicket(updatedTicket) {
    setSupportTickets((current) => current.map((item) => (
      item.id === ticket.id ? updatedTicket : item
    )));
  }

  function showMessage(value, isError = false) {
    setMessage(value);
    setMessageIsError(isError);
  }

  function sendReply() {
    const result = appendSupportPreviewReply(ticket, reply, {
      id: `${ticket.id}-M${ticket.messages.length + 1}-${Date.now()}`,
      createdAt: new Date().toISOString(),
    });
    if (!result.ok) {
      showMessage(result.error, true);
      return;
    }

    updateTicket(result.ticket);
    setReply('');
    showMessage('Reply added to this preview ticket only.');
  }

  function sendFeedback() {
    const result = submitSupportPreviewFeedback(ticket, {
      rating,
      comment,
      submittedAt: new Date().toISOString(),
    });
    if (!result.ok) {
      showMessage(result.error, true);
      return;
    }

    updateTicket(result.ticket);
    showMessage('Feedback saved in this preview session only.');
  }

  return (
    <Screen>
      <Link href="/professional/support" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Help centre</Text>
        </Pressable>
      </Link>
      <ScreenTitle
        eyebrow={ticket.id}
        title={ticket.subject}
        subtitle={`${ticket.category}  ·  ${getSupportStatusLabel(ticket.status)}`}
      />
      <PreviewNotice>
        Sample ticket view. Replies, status changes, and feedback are not sent to or stored by the support service.
      </PreviewNotice>

      {ticket.status === 'REFERRED_TO_ADMIN' ? (
        <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.statusTitle, { color: theme.primary }]}>Referred for authorised review</Text>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            Support can share an authorised status update here. Administrative case details and decisions are not shown in this ticket preview.
          </Text>
        </Surface>
      ) : null}

      {relatedBooking ? (
        <Link
          href={{ pathname: '/professional/booking/[id]', params: { id: relatedBooking.id } }}
          asChild
        >
          <Pressable accessibilityRole="button" style={styles.bookingLink}>
            <Surface style={styles.bookingCard}>
              <Text style={[styles.bookingLabel, { color: theme.textMuted }]}>Related booking</Text>
              <Text style={[styles.statusTitle, { color: theme.primary }]}>
                {relatedBooking.id}  ·  {relatedBooking.title}
              </Text>
            </Surface>
          </Pressable>
        </Link>
      ) : ticket.bookingId ? (
        <Surface style={styles.stateCard}>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            Related booking details are unavailable in this preview session.
          </Text>
        </Surface>
      ) : null}

      <Text style={[styles.sectionTitle, { color: theme.text }]}>Conversation</Text>
      <View style={styles.messages}>
        {ticket.messages.map((item) => {
          const ownMessage = item.sender === 'professional';
          return (
            <Surface
              key={item.id}
              style={[
                styles.messageCard,
                ownMessage && { backgroundColor: theme.surfaceMuted, borderColor: theme.surfaceMuted },
              ]}
            >
              <Text style={[styles.messageSender, { color: ownMessage ? theme.primary : theme.text }]}>
                {ownMessage ? 'You' : 'Support · sample reply'}
              </Text>
              <Text style={[styles.body, { color: theme.text }]}>{item.body}</Text>
              <Text style={[styles.messageTime, { color: theme.textMuted }]}>
                {formatMessageTime(item.createdAt)}
              </Text>
            </Surface>
          );
        })}
      </View>

      {canReply ? (
        <View style={styles.replySection}>
          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Your reply</Text>
          <TextInput
            accessibilityLabel="Reply to support ticket"
            maxLength={1000}
            multiline
            onChangeText={(value) => {
              setReply(value);
              showMessage('');
            }}
            placeholder="Write a reply. Do not include passwords or identity documents."
            placeholderTextColor={theme.textMuted}
            textAlignVertical="top"
            value={reply}
            style={[
              styles.input,
              { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
            ]}
          />
          <ActionButton onPress={sendReply}>Add preview reply</ActionButton>
        </View>
      ) : null}

      {canRate ? (
        <Surface style={styles.feedbackCard}>
          <Text style={[styles.sectionTitle, styles.feedbackTitle, { color: theme.text }]}>
            {ticket.feedback ? 'Support feedback submitted' : 'How did we do?'}
          </Text>
          {ticket.feedback ? (
            <>
              <Text style={[styles.body, { color: theme.primary }]}>
                {ticket.feedback.rating}/5 rating
              </Text>
              {ticket.feedback.comment ? (
                <Text style={[styles.body, { color: theme.textMuted }]}>{ticket.feedback.comment}</Text>
              ) : null}
            </>
          ) : (
            <>
              <View style={styles.ratings}>
                {[1, 2, 3, 4, 5].map((value) => {
                  const selected = rating === value;
                  return (
                    <Pressable
                      key={value}
                      accessibilityRole="button"
                      accessibilityLabel={`${value} out of 5`}
                      accessibilityState={{ selected }}
                      onPress={() => {
                        setRating(value);
                        showMessage('');
                      }}
                      style={[
                        styles.rating,
                        {
                          backgroundColor: selected ? theme.primary : theme.surfaceMuted,
                          borderColor: selected ? theme.primary : theme.border,
                        },
                      ]}
                    >
                      <Text style={[styles.ratingText, { color: selected ? theme.onPrimary : theme.text }]}>
                        {value}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                accessibilityLabel="Optional support feedback comment"
                maxLength={500}
                onChangeText={(value) => {
                  setComment(value);
                  showMessage('');
                }}
                placeholder="Optional comment"
                placeholderTextColor={theme.textMuted}
                value={comment}
                style={[
                  styles.input,
                  styles.commentInput,
                  { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
                ]}
              />
              <ActionButton onPress={sendFeedback}>Submit preview feedback</ActionButton>
            </>
          )}
        </Surface>
      ) : ticket.feedback ? (
        <Surface style={styles.feedbackCard}>
          <Text style={[styles.statusTitle, { color: theme.primary }]}>Feedback submitted</Text>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            {ticket.feedback.rating}/5 rating saved in this preview session.
          </Text>
        </Surface>
      ) : null}

      {!canReply && !ticket.feedback ? (
        <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.body, { color: theme.textMuted }]}>
            This ticket is not accepting replies. If you still need help, create a new support ticket.
          </Text>
          <ActionButton href="/professional/support/contact" secondary>
            Contact support again
          </ActionButton>
        </Surface>
      ) : null}

      {message ? (
        <Text accessibilityLiveRegion="polite" style={[
          styles.notice,
          { color: messageIsError ? theme.danger : theme.primary },
        ]}>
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
  stateCard: {
    gap: 9,
    marginTop: 16,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  body: {
    fontSize: 13,
    lineHeight: 20,
  },
  bookingLink: {
    marginTop: 14,
  },
  bookingCard: {
    gap: 6,
  },
  bookingLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  sectionTitle: {
    marginTop: 24,
    marginBottom: 10,
    fontSize: 16,
    fontWeight: '800',
  },
  messages: {
    gap: 10,
  },
  messageCard: {
    gap: 8,
  },
  messageSender: {
    fontSize: 12,
    fontWeight: '800',
  },
  messageTime: {
    fontSize: 10,
  },
  replySection: {
    gap: 10,
    marginTop: 18,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    minHeight: 120,
    paddingHorizontal: 13,
    paddingTop: 12,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 14,
  },
  feedbackCard: {
    gap: 12,
    marginTop: 22,
  },
  feedbackTitle: {
    marginTop: 0,
    marginBottom: 0,
  },
  ratings: {
    flexDirection: 'row',
    gap: 8,
  },
  rating: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 12,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '800',
  },
  commentInput: {
    minHeight: 48,
    paddingTop: 0,
  },
  notice: {
    marginTop: 14,
    fontSize: 12,
    lineHeight: 18,
  },
});
