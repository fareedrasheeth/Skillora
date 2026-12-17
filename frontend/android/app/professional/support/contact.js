import { useEffect, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { mapApiErrorToForm, validateUploadFile } from '@skillora/shared';
import {
  ActionButton,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../src/features/professional/ProfessionalContext.js';
import {
  getSupportBookingContext,
  validateSupportTicketDraft,
} from '../../../src/features/professional/support.js';

export default function ProfessionalContactSupportScreen() {
  const theme = useProfessionalTheme();
  const router = useRouter();
  const { bookingId } = useLocalSearchParams();
  const {
    accessToken,
    scheduleEvents,
    supportTicketCategories,
    refreshSupportHome,
    createSupportTicket,
  } = useProfessionalProfile();
  const isAuthenticated = Boolean(accessToken);
  const relatedBooking = getSupportBookingContext(scheduleEvents, bookingId);
  const [categoryId, setCategoryId] = useState(() => {
    const preferred = supportTicketCategories.find((item) => (
      relatedBooking
        ? item.name.toLowerCase().includes('book')
        : item.name.toLowerCase() === 'other'
    ));
    return preferred?.id || supportTicketCategories[0]?.id || 'Other';
  });
  const [subject, setSubject] = useState(relatedBooking ? 'Help with a booking' : '');
  const [description, setDescription] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }
    const controller = new AbortController();
    refreshSupportHome({ signal: controller.signal })
      .then(() => {
        setCategoryId((current) => {
          if (supportTicketCategories.some((item) => item.id === current)) {
            return current;
          }
          const preferred = supportTicketCategories.find((item) => (
            relatedBooking
              ? item.name.toLowerCase().includes('book')
              : item.name.toLowerCase() === 'other'
          ));
          return preferred?.id || supportTicketCategories[0]?.id || current;
        });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [isAuthenticated, refreshSupportHome, relatedBooking, supportTicketCategories]);

  async function pickAttachment() {
    if (attachments.length >= 3 || submitting) {
      return;
    }
    setMessage('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled) {
        return;
      }
      const asset = result.assets?.[0];
      if (!asset) {
        setMessage('The picker did not return a file. Please try again.');
        return;
      }
      const validation = validateUploadFile(asset);
      if (!validation.valid) {
        setMessage(validation.reason || 'Unsupported attachment.');
        return;
      }
      setAttachments((current) => [
        ...current,
        {
          name: asset.name || 'attachment',
          mimeType: asset.mimeType || 'application/octet-stream',
          size: asset.size,
          uri: asset.uri,
        },
      ]);
    } catch (error) {
      setMessage(error instanceof Error
        ? `Could not attach file: ${error.message}`
        : 'Could not attach file.');
    }
  }

  async function submitTicket() {
    const selectedCategory = supportTicketCategories.find((item) => item.id === categoryId);
    const draftErrors = validateSupportTicketDraft({
      subject,
      category: 'Other',
      description,
    });
    if (!selectedCategory) {
      draftErrors.category = 'Choose a support category.';
    } else {
      delete draftErrors.category;
    }

    if (Object.keys(draftErrors).length > 0) {
      setErrors(draftErrors);
      setMessage('');
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);
    setErrors({});
    setMessage('');
    try {
      const result = await createSupportTicket({
        subject,
        description,
        categoryId: selectedCategory.id,
        categoryLabel: selectedCategory.name,
        bookingId: relatedBooking?.id || null,
        attachments,
        onUploadProgress: (event) => {
          if (typeof event?.percent === 'number') {
            setUploadProgress(event.percent);
          }
        },
      });
      if (!result?.ok) {
        setErrors(result?.errors || {});
        setMessage(result?.error || 'Check the details highlighted below.');
        return;
      }

      router.replace({
        pathname: '/professional/support/ticket/[id]',
        params: { id: result.ticket.id },
      });
    } catch (error) {
      const mapped = mapApiErrorToForm(error, ['subject', 'description', 'categoryId']);
      setErrors({
        ...(mapped.fieldErrors || {}),
        ...(mapped.fieldErrors?.categoryId ? { category: mapped.fieldErrors.categoryId } : {}),
      });
      setMessage(mapped.formError || error?.message || 'Unable to submit support ticket.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Link href="/professional/support" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Help centre</Text>
        </Pressable>
      </Link>
      <ScreenTitle title="Contact support" subtitle="Tell us what you need help with." />
      {!isAuthenticated ? (
        <PreviewNotice>
          Preview only. Sign in to send live support requests. Do not include passwords, identity documents, payment details, or other sensitive information.
        </PreviewNotice>
      ) : (
        <PreviewNotice>
          Do not include passwords, identity documents, or payment credentials in your message.
        </PreviewNotice>
      )}

      {relatedBooking ? (
        <Surface style={[styles.referenceCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.referenceLabel, { color: theme.textMuted }]}>Booking reference</Text>
          <Text style={[styles.referenceValue, { color: theme.text }]}>
            {relatedBooking.id}  ·  {relatedBooking.title}
          </Text>
          <Text style={[styles.referenceHelp, { color: theme.textMuted }]}>
            Only this booking reference is attached to the ticket.
          </Text>
        </Surface>
      ) : null}

      <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Category</Text>
      <View style={styles.categories}>
        {supportTicketCategories.map((item) => {
          const selected = categoryId === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                setCategoryId(item.id);
                setErrors({});
              }}
              style={[
                styles.category,
                {
                  backgroundColor: selected ? theme.primary : theme.surface,
                  borderColor: selected ? theme.primary : theme.border,
                },
              ]}
            >
              <Text style={[
                styles.categoryText,
                { color: selected ? theme.onPrimary : theme.text },
              ]}>
                {item.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {errors.category ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {errors.category}
        </Text>
      ) : null}

      <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Subject</Text>
      <TextInput
        accessibilityLabel="Support ticket subject"
        accessibilityHint={errors.subject ? `Error: ${errors.subject}` : undefined}
        maxLength={100}
        onChangeText={(value) => {
          setSubject(value);
          setErrors({});
        }}
        placeholder="What do you need help with?"
        placeholderTextColor={theme.textMuted}
        value={subject}
        style={[styles.input, { backgroundColor: theme.surface, borderColor: errors.subject ? theme.danger : theme.border, color: theme.text }]}
      />
      {errors.subject ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {errors.subject}
        </Text>
      ) : null}

      <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Description</Text>
      <TextInput
        accessibilityLabel="Support ticket description"
        accessibilityHint={errors.description ? `Error: ${errors.description}` : undefined}
        maxLength={1000}
        multiline
        onChangeText={(value) => {
          setDescription(value);
          setErrors({});
        }}
        placeholder="Describe the issue and include a non-sensitive reference if helpful."
        placeholderTextColor={theme.textMuted}
        textAlignVertical="top"
        value={description}
        style={[
          styles.input,
          styles.multiline,
          { backgroundColor: theme.surface, borderColor: errors.description ? theme.danger : theme.border, color: theme.text },
        ]}
      />
      {errors.description ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {errors.description}
        </Text>
      ) : null}
      {errors.form ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {errors.form}
        </Text>
      ) : null}
      {message ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {message}
        </Text>
      ) : null}

      <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Attachments (optional, up to 3)</Text>
      <View style={styles.attachmentRow}>
        <Pressable
          accessibilityRole="button"
          disabled={attachments.length >= 3 || submitting}
          onPress={pickAttachment}
          style={[
            styles.category,
            { backgroundColor: theme.surface, borderColor: theme.border, opacity: attachments.length >= 3 ? 0.5 : 1 },
          ]}
        >
          <Text style={[styles.categoryText, { color: theme.primary }]}>Add screenshot or PDF</Text>
        </Pressable>
      </View>
      {attachments.map((file, index) => (
        <View key={`${file.uri}-${index}`} style={[styles.attachmentChip, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}>
          <Text numberOfLines={1} style={[styles.attachmentName, { color: theme.text }]}>
            {file.name}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))}
          >
            <Text style={[styles.categoryText, { color: theme.danger }]}>Remove</Text>
          </Pressable>
        </View>
      ))}
      {submitting && uploadProgress > 0 && uploadProgress < 100 ? (
        <Text style={[styles.referenceHelp, { color: theme.textMuted }]}>
          Uploading attachment ({uploadProgress}%)...
        </Text>
      ) : null}

      <View style={styles.submit}>
        <ActionButton disabled={submitting} onPress={submitTicket}>
          {submitting ? (
            <ActivityIndicator color={theme.onPrimary} size="small" />
          ) : isAuthenticated ? 'Send support ticket' : 'Create preview ticket'}
        </ActionButton>
      </View>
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
  referenceCard: {
    gap: 6,
    marginBottom: 8,
  },
  referenceLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  referenceValue: {
    fontSize: 14,
    fontWeight: '800',
  },
  referenceHelp: {
    fontSize: 11,
    lineHeight: 16,
  },
  fieldLabel: {
    marginTop: 18,
    marginBottom: 8,
    fontSize: 12,
    fontWeight: '700',
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  category: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 11,
    borderWidth: 1,
    borderRadius: 11,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
  },
  input: {
    minHeight: 50,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 14,
  },
  multiline: {
    minHeight: 130,
    paddingTop: 12,
  },
  error: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 17,
  },
  submit: {
    marginTop: 22,
    marginBottom: 14,
  },
  attachmentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  attachmentChip: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  attachmentName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
});
