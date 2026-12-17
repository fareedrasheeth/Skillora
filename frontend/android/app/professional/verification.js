import { useEffect, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { mapApiErrorToForm } from '@skillora/shared';
import {
  ActionButton,
  FeedbackMessage,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  StatusBadge,
  Surface,
  TextField,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import {
  getVerificationStatus,
  updateVerificationDraft,
  validateVerificationDocument,
  validateVerificationSubmission,
} from '../../src/features/professional/verification.js';

const documentFields = [
  { key: 'identityDocument', label: 'Identity document', hint: 'Government-issued identity document' },
  { key: 'tradeCertificate', label: 'Trade qualification', hint: 'Certificate or trade qualification' },
];

const VERIFICATION_FIELDS = ['legalName', 'identityDocument', 'tradeCertificate'];

export default function ProfessionalVerificationScreen() {
  const router = useRouter();
  const theme = useProfessionalTheme();
  const {
    profile,
    isAuthenticated,
    verification,
    setVerification,
    verificationStatus,
    verificationError,
    verificationUploadProgress,
    refreshVerificationStatus,
    submitVerification,
  } = useProfessionalProfile();
  const [legalName, setLegalName] = useState(verification.legalName || profile.fullName);
  const [fieldErrors, setFieldErrors] = useState({});
  const [pageError, setPageError] = useState('');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    const controller = new AbortController();
    refreshVerificationStatus({ signal: controller.signal })
      .then((loaded) => {
        if (loaded?.legalName) {
          setLegalName(loaded.legalName);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [isAuthenticated, refreshVerificationStatus]);

  const status = getVerificationStatus(verification.status);
  const statusTone = status.tone === 'muted' ? 'neutral' : status.tone;
  const statusColor = {
    muted: theme.textMuted,
    warning: theme.warning,
    danger: theme.danger,
    success: theme.success,
  }[status.tone];

  async function chooseDocument(field) {
    setPageError('');
    setFeedbackMessage('');
    setFieldErrors((current) => ({ ...current, [field]: undefined }));

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) {
        return;
      }

      const asset = result.assets?.[0];
      if (!asset) {
        setPageError('The document picker did not return a file. Please try again.');
        return;
      }

      const error = validateVerificationDocument(asset);
      if (error) {
        setFieldErrors((current) => ({ ...current, [field]: error }));
        return;
      }

      const fileIdKey = field === 'identityDocument' ? 'identityFileId' : 'tradeCertificateFileId';
      setVerification((current) => ({
        ...updateVerificationDraft(current, {
          [field]: {
            name: asset.name,
            mimeType: asset.mimeType || '',
            size: asset.size,
            uri: asset.uri,
          },
          [fileIdKey]: null,
        }),
      }));
    } catch (error) {
      setPageError(error instanceof Error
        ? `Could not open the document picker: ${error.message}`
        : 'Could not open the document picker.');
    }
  }

  function removeDocument(field) {
    const fileIdKey = field === 'identityDocument' ? 'identityFileId' : 'tradeCertificateFileId';
    setVerification((current) => ({
      ...updateVerificationDraft(current, { [field]: null, [fileIdKey]: null }),
    }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setFeedbackMessage('');
  }

  async function handleSubmit() {
    setPageError('');
    setFeedbackMessage('');
    const validationErrors = validateVerificationSubmission({
      legalName,
      identityDocument: verification.identityDocument,
      tradeCertificate: verification.tradeCertificate,
    });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    try {
      const result = await submitVerification({
        legalName,
        identityDocument: verification.identityDocument,
        tradeCertificate: verification.tradeCertificate,
      });
      if (!result.ok) {
        setFieldErrors(result.errors || {});
        return;
      }
      setFeedbackMessage(result.mode === 'live'
        ? 'Verification documents uploaded and submitted for administrative review.'
        : 'Preview submission prepared locally. Sign in to upload and submit to Administration.');
    } catch (error) {
      const mapped = mapApiErrorToForm(error, VERIFICATION_FIELDS);
      setFieldErrors(mapped.fieldErrors);
      setPageError(mapped.requestId ? `${mapped.formError} (Ref: ${mapped.requestId})` : mapped.formError);
    } finally {
      setSubmitting(false);
    }
  }

  const uploadPercent = Math.round(verificationUploadProgress * 100);

  return (
    <Screen footer={<ProfessionalTabs active="profile" />}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.back()}
        style={styles.back}
      >
        <Text style={[styles.backText, { color: theme.primary }]}>Professional profile</Text>
      </Pressable>
      <ScreenTitle
        eyebrow="Professional account"
        title="Verification"
        subtitle="Upload your identity and trade qualification documents for administrative review."
      />
      <PreviewNotice>
        {isAuthenticated
          ? 'Signed in. Documents upload securely via Skillora and enter Administration review. Updating your legal name or replacing a document resets local review status for resubmission.'
          : 'Preview only. Selected file references stay in app memory and are not uploaded or reviewed. Sign in to submit real verification documents.'}
      </PreviewNotice>

      {isAuthenticated && verificationStatus === 'loading' ? (
        <View style={styles.syncRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.documentHint, { color: theme.textMuted }]}>Checking verification status...</Text>
        </View>
      ) : null}

      {isAuthenticated && verificationStatus === 'error' && !submitting ? (
        <View style={styles.retryBox}>
          <FeedbackMessage message={verificationError} tone="danger" style={styles.inlineFeedback} />
          <ActionButton onPress={() => refreshVerificationStatus().catch(() => {})} secondary>
            Retry status check
          </ActionButton>
        </View>
      ) : null}

      <View style={styles.form}>
        <TextField
          label="Legal name"
          value={legalName}
          disabled={submitting}
          onChangeText={(value) => {
            setLegalName(value);
            setVerification((current) => updateVerificationDraft(current, { legalName: value }));
            setFieldErrors((current) => ({ ...current, legalName: undefined }));
            setFeedbackMessage('');
          }}
          error={fieldErrors.legalName}
          autoComplete="name"
        />
      </View>

      <View style={styles.documents}>
        {documentFields.map((field) => {
          const document = verification[field.key];
          const uploadedId = field.key === 'identityDocument'
            ? verification.identityFileId
            : verification.tradeCertificateFileId;
          return (
            <View key={field.key}>
              <Text style={[styles.documentLabel, { color: theme.textMuted }]}>{field.label}</Text>
              <Surface style={styles.documentCard}>
                <View style={styles.documentCopy}>
                  <Text style={[styles.documentName, { color: theme.text }]}>
                    {document?.name || 'No document selected'}
                  </Text>
                  <Text style={[styles.documentHint, { color: theme.textMuted }]}>
                    {document
                      ? `${typeof document.size === 'number' ? `${Math.ceil(document.size / 1024)} KB` : 'File attached'} · ${uploadedId ? 'Uploaded' : (isAuthenticated ? 'Ready to upload' : 'Stored locally for preview')}`
                      : field.hint}
                  </Text>
                </View>
                {document ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${field.label}`}
                    disabled={submitting}
                    onPress={() => removeDocument(field.key)}
                    style={styles.removeButton}
                  >
                    <Text style={[styles.removeText, { color: theme.danger }]}>Remove</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Choose ${field.label}`}
                  disabled={submitting}
                  onPress={() => chooseDocument(field.key)}
                  style={[styles.chooseButton, { backgroundColor: theme.surfaceMuted }]}
                >
                  <Text style={[styles.chooseText, { color: theme.primary }]}>
                    {document ? 'Replace' : 'Choose'}
                  </Text>
                </Pressable>
              </Surface>
              {fieldErrors[field.key] ? (
                <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
                  {fieldErrors[field.key]}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      <Surface style={[styles.statusCard, { backgroundColor: theme.surfaceMuted }]}>
        <View style={styles.statusHeader}>
          <Text accessibilityLiveRegion="polite" style={[styles.statusLabel, { color: statusColor }]}>
            {status.label}
          </Text>
          <StatusBadge label={status.label.toUpperCase()} tone={statusTone} />
        </View>
        <Text style={[styles.statusDescription, { color: theme.text }]}>{status.description}</Text>
        {verification.reviewNotes ? (
          <Text style={[styles.reviewNotes, { color: theme.danger }]}>
            Reviewer note: {verification.reviewNotes}
          </Text>
        ) : null}
      </Surface>

      {submitting && isAuthenticated ? (
        <Text accessibilityLiveRegion="polite" style={[styles.uploadHint, { color: theme.primary }]}>
          Uploading verification documents ({uploadPercent}%)...
        </Text>
      ) : null}

      <FeedbackMessage message={pageError} tone="danger" />
      <FeedbackMessage message={feedbackMessage} tone="success" />

      <View style={styles.submit}>
        <ActionButton
          loading={submitting}
          loadingLabel="Submitting verification..."
          onPress={handleSubmit}
        >
          {isAuthenticated
            ? (verification.status === 'correction_requested' || verification.status === 'rejected'
              ? 'Resubmit for verification'
              : 'Upload & submit for verification')
            : 'Prepare submission preview'}
        </ActionButton>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  retryBox: {
    gap: 8,
    marginTop: 12,
  },
  inlineFeedback: {
    marginTop: 0,
  },
  form: {
    marginTop: 16,
  },
  documents: {
    gap: 16,
    marginTop: 2,
  },
  documentLabel: {
    marginBottom: 7,
    fontSize: 13,
    fontWeight: '600',
  },
  documentCard: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  documentCopy: {
    flex: 1,
    gap: 4,
  },
  documentName: {
    fontSize: 13,
    fontWeight: '700',
  },
  documentHint: {
    fontSize: 11,
    lineHeight: 16,
  },
  chooseButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 11,
    borderRadius: 10,
  },
  chooseText: {
    fontSize: 12,
    fontWeight: '700',
  },
  removeButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  removeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusCard: {
    gap: 8,
    marginTop: 22,
    borderWidth: 0,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusLabel: {
    fontSize: 14,
    fontWeight: '800',
  },
  statusDescription: {
    fontSize: 12,
    lineHeight: 18,
  },
  reviewNotes: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  uploadHint: {
    marginTop: 12,
    fontSize: 12,
    fontWeight: '700',
  },
  error: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 17,
  },
  submit: {
    marginTop: 20,
    marginBottom: 24,
  },
});
