import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ArrowRight, Paperclip, Send } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  AttachmentStrip,
  ChatBubble,
  ConnectionStatusBanner,
  CustomerHeaderBar,
  StatusBadge,
} from '@/components/customer';
import { CategoryIcon } from '@/features/customer/discovery/categoryIcons';
import AttachFileSheet from '@/features/customer/requests/AttachFileSheet';
import { FILE_UPLOAD_PURPOSES } from '../../../../shared/src/fileUpload';
import { findCategoryBySlugOrName } from '../../../../shared/src/customerDiscovery';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerTracking } from '@/hooks/useCustomerTracking';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useCustomerToast } from '@/context/CustomerToastContext';
import { getTouchHitSlop } from '@/constants/customerTheme';

/**
 * 21-nimal-perera — chat / Nimal Perera
 */
export default function ServiceChatScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const {
    getConversationById,
    getMessagesForConversation,
    sendServiceMessage,
  } = useCustomerTracking();
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();
  const { showToast } = useCustomerToast();

  const conversationId =
    typeof params.conversationId === 'string'
      ? params.conversationId
      : 'conv-bk-1842';
  const conversation = getConversationById(conversationId);
  const messages = getMessagesForConversation(conversationId);

  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [attachOpen, setAttachOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const cat = findCategoryBySlugOrName(
    conversation?.categorySlug || 'ac-repair'
  );

  async function handleSend() {
    if (!draft.trim() && attachments.length === 0) {
      return;
    }
    setSending(true);
    try {
      await sendServiceMessage(conversationId, {
        body: draft,
        attachments,
      });
      setDraft('');
      setAttachments([]);
      showToast('Message sent');
    } finally {
      setSending(false);
    }
  }

  return (
    <CustomerScreenLayout padded={false}>
      <View style={[styles.headerPad, { paddingHorizontal: spacing.sideMargin }]}>
        <CustomerHeaderBar
          title={conversation?.participantName || 'Nimal Perera'}
        />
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
        {/* Booking context card matching 21-nimal-perera.png */}
        <View
          style={[
            styles.contextCard,
            {
              backgroundColor: colors.paper,
              borderColor: colors.line,
              borderRadius: radii.surface,
              padding: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <View style={styles.cardTop}>
            <View style={[styles.tradeRow, { gap: spacing.sm }]}>
              <CategoryIcon
                name={cat?.iconName || 'AirVent'}
                size={20}
                color={colors.accent}
              />
              <Text
                style={[
                  typography.title,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {conversation?.categoryName || 'AC repair'}
              </Text>
            </View>
            <StatusBadge
              label={conversation?.bookingStatus || 'Booked'}
              tone="good"
            />
          </View>

          <Text
            style={[
              typography.copy,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            {conversation?.dateLabel || '16 Dec'} ·{' '}
            {conversation?.bookingId || 'BK-1842'}
          </Text>

          <View style={[styles.divider, { backgroundColor: colors.line }]} />

          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push(
                CUSTOMER_FEATURE_ROUTES.visitDetails(
                  conversation?.bookingId || 'BK-1842'
                )
              )
            }
            style={styles.detailsRow}
          >
            <Text
              style={[
                typography.ui,
                { color: colors.accent, includeFontPadding: false },
              ]}
            >
              View details
            </Text>
            <ArrowRight size={17} color={colors.accent} strokeWidth={2} />
          </Pressable>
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
      </ScrollView>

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

      {/* Bottom message composer */}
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
            disabled={sending || (!draft.trim() && attachments.length === 0)}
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

      <AttachFileSheet
        visible={attachOpen}
        defaultFileName="ac-unit-photo.jpg"
        purpose={FILE_UPLOAD_PURPOSES.SERVICE_CHAT_ATTACHMENT}
        onAttach={(file) => setAttachments((prev) => [...prev, file])}
        onClose={() => setAttachOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  headerPad: {
    paddingTop: 4,
  },
  contextCard: {
    borderWidth: 1,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tradeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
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
