import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Clock3, Paperclip } from 'lucide-react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  AttachmentStrip,
  CustomerButton,
  CustomerHeaderBar,
  CustomerInput,
  FilterChip,
} from '@/components/customer';
import FormErrorBanner from '@/features/customer/auth/FormErrorBanner';
import AttachFileSheet from '@/features/customer/requests/AttachFileSheet';
import {
  SUPPORT_TICKET_CATEGORIES,
  validateSupportTicketForm,
} from '../../../../shared/src/customerSupport';
import { FILE_UPLOAD_PURPOSES } from '../../../../shared/src/fileUpload';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';
import { useCustomerSupport } from '@/hooks/useCustomerSupport';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

/**
 * 26-contact-support — Create a support ticket (AT-01)
 */
export default function ContactSupportScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { customer } = useCustomerAuth();
  const { createTicket } = useCustomerSupport();
  const { colors, typography, radii, spacing, accessibility } =
    useCustomerTheme();

  const caseRef = typeof params.caseRef === 'string' ? params.caseRef : null;

  const [category, setCategory] = useState(SUPPORT_TICKET_CATEGORIES[0]);
  const [subject, setSubject] = useState(
    caseRef ? 'Warranty follow-up' : ''
  );
  const [description, setDescription] = useState(
    caseRef ? `Any updates on case ${caseRef}?` : ''
  );
  const [attachments, setAttachments] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const customerName = customer?.fullName || 'Anjali Fernando';

  async function handleSubmit() {
    const check = validateSupportTicketForm({
      category,
      subject,
      description,
    });
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setFormError(null);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);
    try {
      const created = await createTicket({
        category,
        subject,
        description,
        attachments,
      });
      router.replace(CUSTOMER_FEATURE_ROUTES.supportThread(created.id));
    } catch (err) {
      setFormError(
        err?.message || 'Unable to create support ticket right now.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <CustomerScreenLayout scrollable>
      <View
        style={[
          styles.container,
          {
            paddingTop: spacing.xs,
            paddingBottom: spacing.sectionSm,
            gap: spacing.lg,
          },
        ]}
      >
        <View style={{ gap: spacing.lg }}>
          <CustomerHeaderBar title="Contact support" />

          <Text
            style={[
              typography.title,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            {customerName} · Customer
          </Text>

          {formError ? (
            <FormErrorBanner title="Unable to create ticket" message={formError} />
          ) : null}

          <View style={{ gap: spacing.sm }}>
            <CustomerInput
              name="category"
              label="Category"
              placeholder="Support with a reference"
              value={category}
              fieldErrors={fieldErrors}
              onChangeText={(text) => {
                setCategory(text);
                if (fieldErrors.category) {
                  setFieldErrors((prev) => ({ ...prev, category: null }));
                }
              }}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.chipsRow, { gap: spacing.sm }]}
            >
              {SUPPORT_TICKET_CATEGORIES.map((item) => (
                <FilterChip
                  key={item}
                  label={item}
                  selected={category === item}
                  onPress={() => {
                    setCategory(item);
                    if (fieldErrors.category) {
                      setFieldErrors((prev) => ({ ...prev, category: null }));
                    }
                  }}
                />
              ))}
            </ScrollView>
          </View>

          <CustomerInput
            name="subject"
            label="Subject"
            placeholder="Warranty follow-up"
            value={subject}
            fieldErrors={fieldErrors}
            onChangeText={(text) => {
              setSubject(text);
              if (fieldErrors.subject) {
                setFieldErrors((prev) => ({ ...prev, subject: null }));
              }
            }}
          />

          <CustomerInput
            name="description"
            label="Description"
            placeholder="Any updates on case CA-318?"
            value={description}
            multiline
            numberOfLines={3}
            fieldErrors={fieldErrors}
            onChangeText={(text) => {
              setDescription(text);
              if (fieldErrors.description) {
                setFieldErrors((prev) => ({ ...prev, description: null }));
              }
            }}
          />

          <View>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: colors.line }}
              onPress={() => setAttachOpen(true)}
              style={({ pressed }) => [
                styles.row,
                {
                  minHeight: Math.max(66, accessibility.minTouchTarget),
                  borderBottomColor: colors.line,
                  paddingVertical: spacing.md,
                  gap: spacing.md,
                  opacity: pressed ? 0.84 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: colors.sky, borderRadius: radii.control },
                ]}
              >
                <Paperclip size={20} color={colors.blue} strokeWidth={1.85} />
              </View>
              <View style={styles.rowText}>
                <Text
                  style={[
                    typography.title,
                    { color: colors.ink, includeFontPadding: false },
                  ]}
                >
                  Add attachment
                </Text>
                <Text
                  style={[
                    typography.copy,
                    { color: colors.sub, includeFontPadding: false },
                  ]}
                >
                  Visible to authorised reviewers
                </Text>
              </View>
              <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
            </Pressable>

            {attachments.length > 0 ? (
              <View style={{ paddingTop: spacing.sm }}>
                <AttachmentStrip
                  files={attachments}
                  onRemoveFile={(_f, idx) =>
                    setAttachments((prev) => prev.filter((_, i) => i !== idx))
                  }
                />
              </View>
            ) : null}
          </View>

          <View
            style={[
              styles.callout,
              {
                backgroundColor: colors.honey,
                borderRadius: radii.surface,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <Clock3
              size={20}
              color={colors.warn}
              strokeWidth={1.9}
              style={styles.calloutIcon}
            />
            <View style={styles.calloutText}>
              <Text
                style={[
                  typography.strong,
                  { color: colors.warn, includeFontPadding: false },
                ]}
              >
                Keep private details safe
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                Include a reference. Leave out passwords, identity documents and
                payment details.
              </Text>
            </View>
          </View>
        </View>

        <CustomerButton
          title="Create ticket"
          loading={submitting}
          onPress={handleSubmit}
        />
      </View>

      <AttachFileSheet
        visible={attachOpen}
        defaultFileName="service-report.pdf"
        purpose={FILE_UPLOAD_PURPOSES.SUPPORT_ATTACHMENT}
        onAttach={(file) => setAttachments((prev) => [...prev, file])}
        onClose={() => setAttachOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  callout: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  calloutIcon: {
    marginTop: 2,
  },
  calloutText: {
    flex: 1,
    gap: 4,
  },
});
