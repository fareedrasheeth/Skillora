import { useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { mapApiErrorToForm, validateUploadFile } from '@skillora/shared';
import {
  ActionButton,
  FeedbackMessage,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  TextField,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { validateSuspensionAppeal } from '../../src/features/professional/auth.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';

const APPEAL_FIELDS = ['email', 'suspensionRef', 'grounds'];

export default function ProfessionalAppealSuspensionScreen() {
  const theme = useProfessionalTheme();
  const params = useLocalSearchParams();
  const {
    profile,
    suspensionRef: contextSuspensionRef,
    submitSuspensionAppeal,
  } = useProfessionalProfile();

  const initialEmail = typeof params.email === 'string' && params.email.trim()
    ? params.email.trim()
    : (profile?.email || '');
  const initialRef = typeof params.ref === 'string' && params.ref.trim()
    ? params.ref.trim()
    : (contextSuspensionRef || '');

  const [email, setEmail] = useState(initialEmail);
  const [suspensionRef, setSuspensionRef] = useState(initialRef);
  const [grounds, setGrounds] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ message: '', tone: 'info', requestId: '' });
  const [submitting, setSubmitting] = useState(false);

  function updateField(field, setter, value) {
    setter(value);
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFeedback({ message: '', tone: 'info', requestId: '' });
  }

  async function pickEvidence() {
    setErrors((current) => ({ ...current, evidence: undefined }));
    setFeedback({ message: '', tone: 'info', requestId: '' });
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
      const check = validateUploadFile(asset, {
        allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'],
      });
      if (!check.valid) {
        setErrors((current) => ({ ...current, evidence: check.reason }));
        return;
      }

      setEvidenceFile({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType || 'application/pdf',
        size: asset.size,
      });
    } catch {
      setErrors((current) => ({
        ...current,
        evidence: 'Unable to open the document picker. Try again.',
      }));
    }
  }

  async function handleSubmit() {
    const validationErrors = validateSuspensionAppeal({ email, suspensionRef, grounds });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFeedback({ message: '', tone: 'info', requestId: '' });
      return;
    }

    setSubmitting(true);
    setErrors({});
    setFeedback({ message: '', tone: 'info', requestId: '' });
    try {
      const result = await submitSuspensionAppeal({
        email,
        suspensionRef,
        grounds,
        files: evidenceFile ? [evidenceFile] : [],
      });
      const reference = result?.reference || result?.id || suspensionRef.trim();
      setGrounds('');
      setEvidenceFile(null);
      setFeedback({
        message: `Suspension appeal submitted (Ref: ${reference}). Support will verify account ownership before sharing updates.`,
        tone: 'success',
        requestId: '',
      });
    } catch (error) {
      const mapped = mapApiErrorToForm(error, APPEAL_FIELDS);
      setErrors(mapped.fieldErrors);
      setFeedback({
        message: mapped.formError,
        tone: error?.code === 'NETWORK_ERROR' ? 'info' : 'danger',
        requestId: mapped.requestId || '',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Link href="/professional/sign-in" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Sign in</Text>
        </Pressable>
      </Link>
      <ScreenTitle
        eyebrow="Account access"
        title="Appeal a suspension"
        subtitle="Submit your suspension reference and grounds for administrative review."
      />
      <PreviewNotice>
        Appeal access only. Support verifies account ownership before sharing account details; other access remains paused during review.
      </PreviewNotice>

      <View style={styles.form}>
        <TextField
          label="Account email"
          value={email}
          onChangeText={(value) => updateField('email', setEmail, value)}
          error={errors.email}
          disabled={submitting}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <TextField
          label="Suspension reference"
          value={suspensionRef}
          onChangeText={(value) => updateField('suspensionRef', setSuspensionRef, value)}
          error={errors.suspensionRef}
          disabled={submitting}
          autoCapitalize="characters"
        />
        <TextField
          label="Grounds for review"
          value={grounds}
          onChangeText={(value) => updateField('grounds', setGrounds, value)}
          error={errors.grounds}
          disabled={submitting}
        />

        <Surface style={styles.evidenceCard}>
          <Text style={[styles.evidenceTitle, { color: theme.text }]}>Supporting evidence (optional)</Text>
          <Text style={[styles.evidenceMeta, { color: theme.textMuted }]}>
            {evidenceFile ? evidenceFile.name : 'PDF, JPG, or PNG up to 10 MB.'}
          </Text>
          {errors.evidence ? (
            <Text accessibilityLiveRegion="polite" style={[styles.evidenceError, { color: theme.danger }]}>
              {errors.evidence}
            </Text>
          ) : null}
          <ActionButton disabled={submitting} onPress={pickEvidence} secondary>
            {evidenceFile ? 'Change evidence file' : 'Attach evidence file'}
          </ActionButton>
        </Surface>

        <FeedbackMessage
          message={feedback.requestId ? `${feedback.message} (Ref: ${feedback.requestId})` : feedback.message}
          tone={feedback.tone}
          style={styles.feedback}
        />
        <ActionButton
          loading={submitting}
          loadingLabel="Submitting appeal..."
          onPress={handleSubmit}
        >
          Submit appeal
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
  form: {
    marginTop: 18,
  },
  evidenceCard: {
    gap: 8,
    marginBottom: 16,
  },
  evidenceTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  evidenceMeta: {
    fontSize: 12,
    lineHeight: 18,
  },
  evidenceError: {
    fontSize: 12,
    lineHeight: 17,
  },
  feedback: {
    marginTop: 0,
    marginBottom: 14,
  },
});
