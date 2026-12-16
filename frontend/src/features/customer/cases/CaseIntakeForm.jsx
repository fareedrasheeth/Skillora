import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ChevronRight,
  FileCheck2,
  Info,
  Paperclip,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  AttachmentStrip,
  CustomerButton,
  CustomerHeaderBar,
  CustomerInput,
} from '@/components/customer';
import FormErrorBanner from '@/features/customer/auth/FormErrorBanner';
import AttachFileSheet from '@/features/customer/requests/AttachFileSheet';
import WorkEvidenceSheet from '@/features/customer/tracking/WorkEvidenceSheet';
import {
  CASE_TYPES,
  validateCaseSubmission,
} from '../../../../shared/src/customerCases';
import { FILE_UPLOAD_PURPOSES } from '../../../../shared/src/fileUpload';
import { CUSTOMER_FEATURE_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function CaseAttachmentRow({
  icon: Icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  onPress,
}) {
  const { colors, typography, radii, spacing, accessibility } =
    useCustomerTheme();

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: colors.line }}
      onPress={onPress}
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
          { backgroundColor: iconBg, borderRadius: radii.control },
        ]}
      >
        <Icon size={20} color={iconColor} strokeWidth={1.85} />
      </View>
      <View style={styles.rowText}>
        <Text
          style={[
            typography.title,
            { color: colors.ink, includeFontPadding: false },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            typography.copy,
            { color: colors.sub, includeFontPadding: false },
          ]}
        >
          {subtitle}
        </Text>
      </View>
      <ChevronRight size={19} color={colors.sub} strokeWidth={1.85} />
    </Pressable>
  );
}

/**
 * Shared mobile intake form for 13-warranty-request and 14-report-an-issue
 */
export default function CaseIntakeForm({
  mode = CASE_TYPES.WARRANTY,
  headerTitle,
  bookingLabel,
  bookingId = 'BK-1842',
  workOrderId = 'WO-904',
  categoryName = 'AC repair',
  subjectPlaceholder,
  detailsPlaceholder,
  infoTitle = 'What happens next',
  infoBody,
  submitLabel,
  uploadPurpose = FILE_UPLOAD_PURPOSES.WARRANTY_EVIDENCE,
  defaultAttachmentName = 'ac-leak-photo.jpg',
  warrantyEligible = true,
  warrantyWarningText,
  onSubmitCase,
}) {
  const router = useRouter();
  const { colors, typography, radii, spacing } = useCustomerTheme();

  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [attachOpen, setAttachOpen] = useState(false);
  const [evidenceOpen, setEvidenceOpen] = useState(false);

  const warrantyBlocked =
    mode === CASE_TYPES.WARRANTY && warrantyEligible === false;

  const bannerMessage =
    formError || (warrantyBlocked ? warrantyWarningText : null);

  async function handleSubmit() {
    const check = validateCaseSubmission({
      type: mode,
      subject,
      details,
      withinWarranty: warrantyEligible,
    });

    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setFormError(check.formError);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);

    try {
      const created = await onSubmitCase({
        workOrderId,
        bookingId,
        categoryName,
        subject,
        details,
        attachments,
        serviceReportIncluded: true,
      });
      router.replace(
        CUSTOMER_FEATURE_ROUTES.caseReceived(created?.id || 'CA-318')
      );
    } catch (err) {
      setFormError(
        err?.message || 'Unable to submit your request right now.'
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
          <CustomerHeaderBar title={headerTitle} />

          {bannerMessage ? (
            <View style={{ gap: spacing.sm }}>
              <FormErrorBanner
                title={
                  warrantyBlocked
                    ? 'Warranty window ended'
                    : 'Unable to submit'
                }
                message={bannerMessage}
              />
              {warrantyBlocked ? (
                <CustomerButton
                  title="Raise a dispute instead"
                  variant="secondary"
                  onPress={() =>
                    router.replace(
                      CUSTOMER_FEATURE_ROUTES.reportIssue(workOrderId)
                    )
                  }
                />
              ) : null}
            </View>
          ) : null}

          <CustomerInput
            name="booking"
            label="Booking"
            value={bookingLabel}
            editable={false}
          />

          <CustomerInput
            name="subject"
            label="Subject"
            placeholder={subjectPlaceholder}
            value={subject}
            fieldErrors={fieldErrors}
            returnKeyType="next"
            onChangeText={(text) => {
              setSubject(text);
              if (fieldErrors.subject) {
                setFieldErrors((prev) => ({ ...prev, subject: null }));
              }
              if (formError) {
                setFormError(null);
              }
            }}
          />

          <CustomerInput
            name="details"
            label="Details"
            placeholder={detailsPlaceholder}
            value={details}
            multiline
            numberOfLines={4}
            fieldErrors={fieldErrors}
            onChangeText={(text) => {
              setDetails(text);
              if (fieldErrors.details) {
                setFieldErrors((prev) => ({ ...prev, details: null }));
              }
              if (formError) {
                setFormError(null);
              }
            }}
          />

          <View>
            <CaseAttachmentRow
              icon={Paperclip}
              iconBg={colors.sky}
              iconColor={colors.blue}
              title="Attach evidence or plans"
              subtitle="Images and PDF files"
              onPress={() => setAttachOpen(true)}
            />

            {attachments.length > 0 ? (
              <View style={{ paddingVertical: spacing.sm }}>
                <AttachmentStrip
                  files={attachments}
                  onRemoveFile={(target, idx) =>
                    setAttachments((prev) =>
                      prev.filter((item, itemIdx) =>
                        item.id ? item.id !== target.id : itemIdx !== idx
                      )
                    )
                  }
                />
              </View>
            ) : null}

            <CaseAttachmentRow
              icon={FileCheck2}
              iconBg={colors.mint}
              iconColor={colors.good}
              title="Service report.pdf"
              subtitle="Included from this booking"
              onPress={() => setEvidenceOpen(true)}
            />
          </View>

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
                {infoTitle}
              </Text>
              <Text
                style={[
                  typography.copy,
                  { color: colors.ink, includeFontPadding: false },
                ]}
              >
                {infoBody}
              </Text>
            </View>
          </View>
        </View>

        <CustomerButton
          title={submitLabel}
          loading={submitting}
          disabled={submitting || warrantyBlocked}
          onPress={handleSubmit}
        />
      </View>

      <AttachFileSheet
        visible={attachOpen}
        defaultFileName={defaultAttachmentName}
        purpose={uploadPurpose}
        onAttach={(file) => setAttachments((prev) => [...prev, file])}
        onClose={() => setAttachOpen(false)}
      />

      <WorkEvidenceSheet
        visible={evidenceOpen}
        bookingId={bookingId}
        onClose={() => setEvidenceOpen(false)}
      />
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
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
});
