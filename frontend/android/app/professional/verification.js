import { useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  Surface,
  TextField,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import {
  createVerificationSubmissionPreview,
  getVerificationStatus,
  updateVerificationDraft,
  validateVerificationDocument,
} from '../../src/features/professional/verification.js';

const documentFields = [
  { key: 'identityDocument', label: 'Identity document', hint: 'Government-issued identity document' },
  { key: 'tradeCertificate', label: 'Trade qualification', hint: 'Certificate or trade qualification' },
];

export default function ProfessionalVerificationScreen() {
  const router = useRouter();
  const theme = useProfessionalTheme();
  const { profile, verification, setVerification } = useProfessionalProfile();
  const [legalName, setLegalName] = useState(verification.legalName || profile.fullName);
  const [fieldErrors, setFieldErrors] = useState({});
  const [pageError, setPageError] = useState('');
  const status = getVerificationStatus(verification.status);
  const statusColor = {
    muted: theme.textMuted,
    warning: theme.warning,
    danger: theme.danger,
    success: theme.success,
  }[status.tone];

  async function chooseDocument(field) {
    setPageError('');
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

      setVerification((current) => ({
        ...updateVerificationDraft(current, {
          [field]: {
            name: asset.name,
            mimeType: asset.mimeType || '',
            size: asset.size,
            uri: asset.uri,
          },
        }),
      }));
    } catch (error) {
      setPageError(error instanceof Error
        ? `Could not open the document picker: ${error.message}`
        : 'Could not open the document picker.');
    }
  }

  function removeDocument(field) {
    setVerification((current) => ({
      ...updateVerificationDraft(current, { [field]: null }),
    }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  function submitPreview() {
    const result = createVerificationSubmissionPreview(verification, legalName);
    setPageError('');
    if (!result.ok) {
      setFieldErrors(result.errors);
      return;
    }

    setFieldErrors({});
    setVerification(result.verification);
  }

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
        subtitle="Prepare your identity and trade qualification documents for review."
      />
      <PreviewNotice>
        Preview only. Selected file references stay in app memory and are not uploaded or reviewed. Changing your name or documents resets the local status. Do not use real identity documents in this preview.
      </PreviewNotice>

      <View style={styles.form}>
        <TextField
          label="Legal name"
          value={legalName}
          onChangeText={(value) => {
            setLegalName(value);
            setVerification((current) => updateVerificationDraft(current, { legalName: value }));
            setFieldErrors((current) => ({ ...current, legalName: undefined }));
          }}
          error={fieldErrors.legalName}
          autoComplete="name"
        />
      </View>

      <View style={styles.documents}>
        {documentFields.map((field) => {
          const document = verification[field.key];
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
                      ? `${typeof document.size === 'number' ? `${Math.ceil(document.size / 1024)} KB` : 'File size unavailable'} · Stored locally for preview`
                      : field.hint}
                  </Text>
                </View>
                {document ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${field.label}`}
                    onPress={() => removeDocument(field.key)}
                    style={styles.removeButton}
                  >
                    <Text style={[styles.removeText, { color: theme.danger }]}>Remove</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Choose ${field.label}`}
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
        <Text accessibilityLiveRegion="polite" style={[styles.statusLabel, { color: statusColor }]}>
          {status.label}
        </Text>
        <Text style={[styles.statusDescription, { color: theme.text }]}>{status.description}</Text>
      </Surface>

      {pageError ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {pageError}
        </Text>
      ) : null}
      <View style={styles.submit}>
        <ActionButton onPress={submitPreview}>Prepare submission preview</ActionButton>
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
    gap: 6,
    marginTop: 22,
    borderWidth: 0,
  },
  statusLabel: {
    fontSize: 14,
    fontWeight: '800',
  },
  statusDescription: {
    fontSize: 12,
    lineHeight: 18,
  },
  error: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 17,
  },
  submit: {
    marginTop: 20,
  },
});
