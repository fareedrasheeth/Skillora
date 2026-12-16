import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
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
  createSupportPreviewTicket,
  getSupportBookingContext,
  supportCategories,
} from '../../../src/features/professional/support.js';

export default function ProfessionalContactSupportScreen() {
  const theme = useProfessionalTheme();
  const router = useRouter();
  const { bookingId } = useLocalSearchParams();
  const { scheduleEvents, setSupportTickets } = useProfessionalProfile();
  const relatedBooking = getSupportBookingContext(scheduleEvents, bookingId);
  const [category, setCategory] = useState(relatedBooking ? 'Bookings' : 'Other');
  const [subject, setSubject] = useState(relatedBooking ? 'Help with a booking' : '');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');

  function submitTicket() {
    const result = createSupportPreviewTicket(
      { subject, category, description },
      {
        id: `SUP-${Date.now()}`,
        createdAt: new Date().toISOString(),
        bookingId: relatedBooking?.id || null,
      },
    );
    if (!result.ok) {
      setErrors(result.errors);
      setMessage('');
      return;
    }

    setSupportTickets((current) => [result.ticket, ...current]);
    router.replace({
      pathname: '/professional/support/ticket/[id]',
      params: { id: result.ticket.id },
    });
  }

  return (
    <Screen>
      <Link href="/professional/support" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Help centre</Text>
        </Pressable>
      </Link>
      <ScreenTitle title="Contact support" subtitle="Tell us what you need help with." />
      <PreviewNotice>
        Preview only. Creating this ticket does not send it to a support team. Do not include passwords, identity documents, payment details, or other sensitive information.
      </PreviewNotice>

      {relatedBooking ? (
        <Surface style={[styles.referenceCard, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.referenceLabel, { color: theme.textMuted }]}>Booking reference</Text>
          <Text style={[styles.referenceValue, { color: theme.text }]}>
            {relatedBooking.id}  ·  {relatedBooking.title}
          </Text>
          <Text style={[styles.referenceHelp, { color: theme.textMuted }]}>
            Only this booking reference is attached to the preview ticket.
          </Text>
        </Surface>
      ) : null}

      <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Category</Text>
      <View style={styles.categories}>
        {supportCategories.map((item) => {
          const selected = category === item;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                setCategory(item);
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
                {item}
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

      <View style={styles.submit}>
        <ActionButton onPress={submitTicket}>Create preview ticket</ActionButton>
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
});
