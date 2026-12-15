import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FileText, Image as ImageIcon, Paperclip, X } from 'lucide-react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { getTouchHitSlop } from '@/constants/customerTheme';

function resolveFileIcon(file) {
  const mime = (file?.mimeType || file?.type || '').toLowerCase();
  if (mime.startsWith('image/')) {
    return ImageIcon;
  }
  return FileText;
}

export function AttachmentStrip({
  files = [],
  onAddPress,
  onRemoveFile,
  onOpenFile,
  addLabel = 'Attach file',
  style,
}) {
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  if (files.length === 0 && !onAddPress) {
    return null;
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.strip, { gap: spacing.sm }, style]}
    >
      {onAddPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={addLabel}
          onPress={onAddPress}
          style={[
            styles.chip,
            {
              minHeight: accessibility.minTouchTarget,
              borderRadius: radii.control,
              backgroundColor: colors.soft,
              borderColor: colors.line,
              paddingHorizontal: spacing.md,
              gap: spacing.xs + 2,
            },
          ]}
        >
          <Paperclip size={16} color={colors.accent} strokeWidth={1.85} />
          <Text
            style={[
              typography.ui,
              { color: colors.accent, includeFontPadding: false },
            ]}
          >
            {addLabel}
          </Text>
        </Pressable>
      ) : null}

      {files.map((file, index) => {
        const key = file.id || file.uri || `${file.name || 'file'}-${index}`;
        const Icon = resolveFileIcon(file);
        const label = file.fileName || file.name || `Attachment ${index + 1}`;

        return (
          <View
            key={key}
            style={[
              styles.chip,
              {
                minHeight: accessibility.minTouchTarget,
                borderRadius: radii.control,
                backgroundColor: colors.paper,
                borderColor: colors.line,
                paddingHorizontal: spacing.md,
                gap: spacing.xs + 2,
              },
            ]}
          >
            <Pressable
              accessibilityRole={onOpenFile ? 'button' : undefined}
              disabled={!onOpenFile}
              onPress={() => onOpenFile?.(file)}
              style={styles.fileMain}
            >
              <Icon size={16} color={colors.sub} strokeWidth={1.85} />
              <Text
                numberOfLines={1}
                style={[
                  typography.small,
                  styles.fileName,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {label}
              </Text>
            </Pressable>

            {onRemoveFile ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${label}`}
                hitSlop={getTouchHitSlop(24)}
                onPress={() => onRemoveFile(file, index)}
                style={styles.removeBtn}
              >
                <X size={15} color={colors.sub} strokeWidth={2} />
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </ScrollView>
  );
}

/**
 * ChatBubble — matches 04-android-customer/screens/21-nimal-perera.png
 */
function ChatBubble({
  body,
  sentAtLabel,
  isOwn = false,
  isRead = false,
  attachments = [],
  onOpenAttachment,
  style,
}) {
  const { colors, typography, radii, spacing } = useCustomerTheme();

  return (
    <View
      style={[
        styles.row,
        isOwn ? styles.ownRow : styles.otherRow,
        style,
      ]}
    >
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: isOwn ? colors.tint : colors.soft,
            borderRadius: radii.surface,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            gap: spacing.xs + 2,
          },
        ]}
      >
        {body ? (
          <Text
            style={[
              typography.body,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            {body}
          </Text>
        ) : null}

        {attachments.length > 0 ? (
          <AttachmentStrip
            files={attachments}
            onOpenFile={onOpenAttachment}
          />
        ) : null}

        {sentAtLabel || isOwn ? (
          <Text
            style={[
              typography.meta,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            {sentAtLabel || ''}
            {isOwn && isRead ? `${sentAtLabel ? ' · ' : ''}Read` : ''}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export default ChatBubble;

const styles = StyleSheet.create({
  row: {
    width: '100%',
    flexDirection: 'row',
  },
  ownRow: {
    justifyContent: 'flex-end',
  },
  otherRow: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
  },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  fileMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fileName: {
    maxWidth: 150,
  },
  removeBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
