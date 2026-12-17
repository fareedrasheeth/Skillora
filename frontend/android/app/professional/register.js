import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { mapApiErrorToForm } from '@skillora/shared';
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
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import { validateEmailVerificationCode } from '../../src/features/professional/auth.js';
import {
  createRegistrationPreviewProfile,
  validateProfessionalRegistration,
} from '../../src/features/professional/validation.js';

const emptyForm = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  trade: '',
};

const REGISTRATION_FIELDS = ['fullName', 'email', 'phone', 'password', 'trade'];

export default function ProfessionalRegistrationScreen() {
  const theme = useProfessionalTheme();
  const router = useRouter();
  const {
    pendingRegistration,
    registerProfessional,
    verifyRegistrationEmail,
    enterPreviewMode,
    setVerification,
    setRegistrationPreviewComplete,
  } = useProfessionalProfile();
  const [form, setForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [feedback, setFeedback] = useState({ message: '', tone: 'info', requestId: '' });
  const [submitting, setSubmitting] = useState(false);
  const [offlineFallbackReady, setOfflineFallbackReady] = useState(false);
  const [verificationStep, setVerificationStep] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [codeError, setCodeError] = useState('');

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setFeedback({ message: '', tone: 'info', requestId: '' });
    setOfflineFallbackReady(false);
  }

  async function handleSubmit() {
    const errors = validateProfessionalRegistration(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFeedback({ message: '', tone: 'info', requestId: '' });
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFeedback({ message: '', tone: 'info', requestId: '' });
    setOfflineFallbackReady(false);
    try {
      await registerProfessional(form);
      setForm((current) => ({ ...current, password: '' }));
      setVerificationStep(true);
      setFeedback({
        message: 'Check your email for the 6-digit verification code to activate your account.',
        tone: 'success',
        requestId: '',
      });
    } catch (error) {
      const mapped = mapApiErrorToForm(error, REGISTRATION_FIELDS);
      setFieldErrors(mapped.fieldErrors);
      setOfflineFallbackReady(error?.code === 'NETWORK_ERROR');
      setFeedback({
        message: mapped.formError,
        tone: error?.code === 'NETWORK_ERROR' ? 'info' : 'danger',
        requestId: mapped.requestId || '',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyEmail() {
    const errorMessage = validateEmailVerificationCode(verificationCode);
    if (errorMessage) {
      setCodeError(errorMessage);
      return;
    }

    setSubmitting(true);
    setCodeError('');
    setFeedback({ message: '', tone: 'info', requestId: '' });
    try {
      await verifyRegistrationEmail({
        email: pendingRegistration?.email || form.email,
        code: verificationCode,
      });
      setForm(emptyForm);
      setVerificationCode('');
      setVerificationStep(false);
      router.replace('/professional/profile');
    } catch (error) {
      const mapped = mapApiErrorToForm(error, ['code', 'email']);
      setCodeError(mapped.fieldErrors.code || '');
      setFeedback({
        message: mapped.formError,
        tone: 'danger',
        requestId: mapped.requestId || '',
      });
    } finally {
      setSubmitting(false);
    }
  }

  function handleContinueOfflinePreview() {
    const result = createRegistrationPreviewProfile(form);
    if (!result.ok) {
      setFieldErrors(result.errors);
      return;
    }

    enterPreviewMode(result.profile);
    setVerification(result.profile.verification);
    setRegistrationPreviewComplete(true);
    setForm(emptyForm);
    router.replace('/professional/profile');
  }

  return (
    <Screen>
      <Link href="/professional" asChild>
        <Pressable accessibilityRole="button" style={styles.backLink}>
          <Text style={[styles.backText, { color: theme.primary }]}>Back to Today</Text>
        </Pressable>
      </Link>

      <ScreenTitle
        eyebrow="Professional account"
        title={verificationStep ? 'Check your email' : 'Create your account'}
        subtitle={verificationStep
          ? `Enter the 6-digit code sent to ${pendingRegistration?.email || form.email}.`
          : 'Add your details to register and set up your professional profile.'}
      />

      {verificationStep ? (
        <Surface style={styles.verifyCard}>
          <TextField
            label="Verification code"
            value={verificationCode}
            onChangeText={(value) => {
              setVerificationCode(value);
              setCodeError('');
              setFeedback({ message: '', tone: 'info', requestId: '' });
            }}
            error={codeError}
            disabled={submitting}
            keyboardType="number-pad"
            autoCapitalize="none"
          />
          <FeedbackMessage
            message={feedback.requestId ? `${feedback.message} (Ref: ${feedback.requestId})` : feedback.message}
            tone={feedback.tone}
            style={styles.feedback}
          />
          <ActionButton
            loading={submitting}
            loadingLabel="Verifying email..."
            onPress={handleVerifyEmail}
          >
            Verify & continue
          </ActionButton>
          <ActionButton
            disabled={submitting}
            onPress={() => setVerificationStep(false)}
            secondary
          >
            Edit registration details
          </ActionButton>
        </Surface>
      ) : (
        <>
          <PreviewNotice>
            Registration submits to the configured Skillora API. If the backend is unreachable, you can choose to continue in a local session preview without storing your password.
          </PreviewNotice>

          <View style={styles.form}>
            <TextField
              label="Full name"
              value={form.fullName}
              onChangeText={(value) => updateField('fullName', value)}
              error={fieldErrors.fullName}
              disabled={submitting}
              autoComplete="name"
            />
            <TextField
              label="Email"
              value={form.email}
              onChangeText={(value) => updateField('email', value)}
              error={fieldErrors.email}
              disabled={submitting}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            <TextField
              label="Phone"
              value={form.phone}
              onChangeText={(value) => updateField('phone', value)}
              error={fieldErrors.phone}
              disabled={submitting}
              keyboardType="phone-pad"
              autoComplete="tel"
            />
            <TextField
              label="Password"
              value={form.password}
              onChangeText={(value) => updateField('password', value)}
              error={fieldErrors.password}
              disabled={submitting}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
            />
            <TextField
              label="Trade or profession"
              value={form.trade}
              onChangeText={(value) => updateField('trade', value)}
              error={fieldErrors.trade}
              disabled={submitting}
            />

            <FeedbackMessage
              message={feedback.requestId ? `${feedback.message} (Ref: ${feedback.requestId})` : feedback.message}
              tone={feedback.tone}
              style={styles.feedback}
            />
            <ActionButton
              loading={submitting}
              loadingLabel="Creating account..."
              onPress={handleSubmit}
            >
              Create account & verify email
            </ActionButton>
            {offlineFallbackReady ? (
              <View style={styles.offlineFallback}>
                <ActionButton onPress={handleContinueOfflinePreview} secondary>
                  Continue in local preview instead
                </ActionButton>
              </View>
            ) : null}
            <Link href="/professional/sign-in" asChild>
              <Pressable accessibilityRole="button" style={styles.signInLink}>
                <Text style={[styles.backText, { color: theme.primary }]}>Already have an account? Sign in</Text>
              </Pressable>
            </Link>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  backLink: {
    minHeight: 44,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  verifyCard: {
    marginTop: 18,
    gap: 12,
  },
  form: {
    marginTop: 20,
  },
  feedback: {
    marginTop: 0,
    marginBottom: 16,
  },
  offlineFallback: {
    marginTop: 10,
  },
  signInLink: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
});
