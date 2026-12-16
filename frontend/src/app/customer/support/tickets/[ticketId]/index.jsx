import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Info, Paperclip, Send } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  AttachmentStrip,
  ChatBubble,
  ConnectionStatusBanner,
  CustomerButton,
  CustomerHeaderBar,
  StatusBadge,
} from '@/components/customer';
import AttachFileSheet from '@/features/customer/requests/AttachFileSheet';
import ReopenTicketSheet from '@/features/customer/support/ReopenTicketSheet';
import { TICKET_STATUSES } from '../../../../../../shared/src/customerSupport';
import { FILE_UPLOAD_PURPOSES } from '../../../../../../shared/src/fileUpload';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerSupport } from '@/hooks/useCustomerSupport';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';
import { getTouchHitSlop } from '@/constants/customerTheme';

function ticketBadgeTone(status) {
  if (
    status === TICKET_STATUSES.RESOLVED ||
    status === TICKET_STATUSES.CLOSED
  ) {
    return 'good';
  }
  if (status === TICKET_STATUSES.REOPENED) {
    return 'warn';
  }
  return 'info';
}

/**
 * 27-sk-2408 — Support ticket detail, live ticket chat & referral projection
 */
export default function SupportTicketDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const {
    getTicketById,
    getMessagesForTicket,
    refreshTicket,
    sendTicketMessage,
    subscribeToTicket,
  } = useCustomerSupport();
  const { colors, typography, radii, spacing, accessibility } =
    useCustomerTheme();
  const { showToast } = useCustomerToast();

  const ticketIdParam =
    typeof params.ticketId === 'string' ? params.ticketId : 'SK-2408';
  const ticket = getTicketById(ticketIdParam);
  const messages = getMessagesForTicket(ticket.id);

  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [attachOpen, setAttachOpen] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    refreshTicket(ticket.id).catch(() => {});
    const unsubscribe = subscribeToTicket(ticket.id);
    return unsubscribe;
  }, [ticket.id, refreshTicket, subscribeToTicket]);

  const isClosed =
    ticket.status === TICKET_STATUSES.RESOLVED ||
    ticket.status === TICKET_STATUSES.CLOSED;

  async function handleSend() {
    if (!draft.trim() && attachments.length === 0) {
      return;
    }
    setSending(true);
    try {
      await sendTicketMessage(ticket.id, {
        body: draft,
        attachments,
      });
      setDraft('');
      setAttachments([]);
      showToast('Reply sent');
    } catch (err) {
      showToast(err?.message || 'Unable to send message right now.', {
        tone: 'error',
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <CustomerScreenLayout padded={false}>
      <View
        style={[styles.headerPad, { paddingHorizontal: spacing.sideMargin }]}
      >
        <CustomerHeaderBar title={ticket.id} />
        <ConnectionStatusBanner style={{ marginBottom: spacing.xs }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: spacing.sideMargin,
          paddingTop: spacing.xs,
          paddingBottom: spacing.lg,
          gap: spacing.lg,
          flexGrow: 1,
        }}
      >
        <View style={{ gap: spacing.sm }}>
          <Text
            style={[
              typography.h1,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            {ticket.subject}
          </Text>

          <View style={[styles.metaRow, { gap: spacing.md }]}>
            <StatusBadge
              label={ticket.statusLabel || 'In progress'}
              tone={ticketBadgeTone(ticket.status)}
            />
            <Text
              style={[
                typography.copy,
                { color: colors.sub, includeFontPadding: false },
              ]}
            >
              {ticket.assigneeName || 'Sam'} ·{' '}
              {ticket.assigneeRole || 'Support officer'}
            </Text>
          </View>
        </View>

        <View style={{ gap: spacing.lg }}>
          {messages.map((msg) => (
            <ChatBubble
              key={msg.id}
              body={msg.body}
              sentAtLabel={msg.sentAtLabel}
              isOwn={msg.senderRole === 'CUSTOMER'}
              isRead={Boolean(msg.isRead)}
              attachments={msg.attachments}
            />
          ))}
        </View>

        {ticket.referral ? (
          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: colors.sky,
                borderRadius: radii.surface,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <Info
              size={20}
              color={colors.blue}
              strokeWidth={1.9}
              style={styles.infoIcon}
            />
            <View style={styles.infoText}>
              <Text
                style={[
                  typography.strong,
                  { color: colors.blue, includeFontPadding: false },
                ]}
              >
                {ticket.referral.title}
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {ticket.referral.body}
              </Text>
            </View>
          </View>
        ) : null}

        {isClosed ? (
          <View style={{ gap: spacing.md, marginTop: spacing.md }}>
            <CustomerButton
              title={
                ticket.feedbackSubmitted
                  ? 'View your feedback'
                  : 'Rate support'
              }
              onPress={() =>
                router.push(CUSTOMER_FEATURE_ROUTES.supportFeedback(ticket.id))
              }
            />
            <CustomerButton
              title="Reopen with a reason"
              variant="secondary"
              onPress={() => setReopenOpen(true)}
            />
          </View>
        ) : null}
      </ScrollView>

      {!isClosed ? (
        <>
          {attachments.length > 0 ? (
            <View
              style={{
                paddingHorizontal: spacing.sideMargin,
                paddingBottom: spacing.sm,
              }}
            >
              <AttachmentStrip
                files={attachments}
                onRemoveFile={(_f, idx) =>
                  setAttachments((prev) => prev.filter((_, i) => i !== idx))
                }
              />
            </View>
          ) : null}

          <View
            style={[
              styles.composerWrap,
              {
                paddingHorizontal: spacing.sideMargin,
                paddingBottom: spacing.md,
                paddingTop: spacing.xs,
              },
            ]}
          >
            <View
              style={[
                styles.composerPill,
                {
                  minHeight: 54,
                  borderRadius: radii.pill,
                  borderColor: colors.edge,
                  backgroundColor: colors.paper,
                  paddingLeft: spacing.md,
                  paddingRight: spacing.xs + 2,
                  gap: spacing.sm,
                },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Attach file"
                hitSlop={getTouchHitSlop(36)}
                onPress={() => setAttachOpen(true)}
                style={styles.attachBtn}
              >
                <Paperclip size={20} color={colors.ink} strokeWidth={1.85} />
              </Pressable>

              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Write a message..."
                placeholderTextColor={colors.sub}
                returnKeyType="send"
                onSubmitEditing={handleSend}
                style={[
                  typography.body,
                  styles.input,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Send message"
                disabled={
                  sending || (!draft.trim() && attachments.length === 0)
                }
                onPress={handleSend}
                style={[
                  styles.sendBtn,
                  {
                    width: accessibility.minTouchTarget - 4,
                    height: accessibility.minTouchTarget - 4,
                    borderRadius: radii.pill,
                    backgroundColor: colors.accent,
                    opacity:
                      sending || (!draft.trim() && attachments.length === 0)
                        ? 0.55
                        : 1,
                  },
                ]}
              >
                <Send size={18} color={colors.white} strokeWidth={2} />
              </Pressable>
            </View>
          </View>
        </>
      ) : null}

      <AttachFileSheet
        visible={attachOpen}
        defaultFileName="service-report.pdf"
        purpose={FILE_UPLOAD_PURPOSES.SUPPORT_ATTACHMENT}
        onAttach={(file) => setAttachments((prev) => [...prev, file])}
        onClose={() => setAttachOpen(false)}
      />

      <ReopenTicketSheet
        visible={reopenOpen}
        ticket={ticket}
        onClose={() => setReopenOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  headerPad: {
    paddingTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoIcon: {
    marginTop: 2,
  },
  infoText: {
    flex: 1,
    gap: 4,
  },
  composerWrap: {
    width: '100%',
  },
  composerPill: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  attachBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    paddingVertical: 0,
  },
  sendBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
