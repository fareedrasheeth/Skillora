import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { mapApiErrorToForm } from '@skillora/shared';
import {
  ActionButton,
  FeedbackMessage,
  PreviewNotice,
  Screen,
  BackHeader,
  ScreenTitle,
  TextField,
} from '../../src/features/professional/components.js';
import {
  validatePasswordResetConfirmDraft,
  validateRecoveryDraft,
} from '../../src/features/professional/auth.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';

export default function ProfessionalRecoveryScreen() {
  const { requestPasswordRecovery, confirmPasswordRecovery } = useProfessionalProfile();
  const [stage, setStage] = useState('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ message: '', tone: 'info', requestId: '' });
  const [submitting, setSubmitting] = useState(false);
  const [resetComplete, setResetComplete] = useState(false);

  async function requestRecovery() {
    const validationErrors = validateRecoveryDraft({ email });
    if (validationErrors.email) {
      setErrors({ email: validationErrors.email });
      setFeedback({ message: '', tone: 'info', requestId: '' });
      return;
    }

    setErrors({});
    setResetComplete(false);
    setSubmitting(true);
    setFeedback({ message: '', tone: 'info', requestId: '' });
    try {
      await requestPasswordRecovery({ email });
      setStage('confirm');
      setFeedback({
        message: 'If an account matches this email, a 6-digit reset code has been sent.',
        tone: 'success',
        requestId: '',
      });
    } catch (requestError) {
      const mapped = mapApiErrorToForm(requestError, ['email']);
      setErrors(mapped.fieldErrors.email ? { email: mapped.fieldErrors.email } : {});
      setFeedback({
        message: mapped.formError,
        tone: requestError?.code === 'NETWORK_ERROR' ? 'info' : 'danger',
        requestId: mapped.requestId || '',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmRecovery() {
    const validationErrors = validatePasswordResetConfirmDraft({ email, code, newPassword });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFeedback({ message: '', tone: 'info', requestId: '' });
      return;
    }

    setErrors({});
    setSubmitting(true);
    setFeedback({ message: '', tone: 'info', requestId: '' });
    try {
      await confirmPasswordRecovery({ email, code, newPassword });
      setCode('');
      setNewPassword('');
      setResetComplete(true);
      setFeedback({
        message: 'Password updated. Sign in with your new password.',
        tone: 'success',
        requestId: '',
      });
    } catch (requestError) {
      const mapped = mapApiErrorToForm(requestError, ['email', 'code', 'newPassword']);
      setErrors(mapped.fieldErrors);
      setFeedback({
        message: mapped.formError,
        tone: requestError?.code === 'NETWORK_ERROR' ? 'info' : 'danger',
        requestId: mapped.requestId || '',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <BackHeader href="/professional/sign-in" label="Back to Sign in">
        <ScreenTitle
          title="Reset your password"
          subtitle={stage === 'confirm'
            ? 'Enter your email, 6-digit reset code, and a new password.'
            : 'Enter your account email to request a 6-digit reset code.'}
        />
      </BackHeader>
      <PreviewNotice>
        {stage === 'confirm'
          ? 'Confirms your 6-digit reset code with the Skillora API and updates your password.'
          : 'Submits a password reset request to the configured Skillora API without creating a session.'}
      </PreviewNotice>
      <View style={styles.form}>
        <TextField
          label="Email"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setErrors((prev) => ({ ...prev, email: '' }));
            setFeedback({ message: '', tone: 'info', requestId: '' });
          }}
          error={errors.email}
          disabled={submitting}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        {stage === 'confirm' ? (
          <>
            <TextField
              label="6-digit reset code"
              value={code}
              onChangeText={(value) => {
                setCode(value);
                setErrors((prev) => ({ ...prev, code: '' }));
                setFeedback({ message: '', tone: 'info', requestId: '' });
              }}
              error={errors.code}
              disabled={submitting}
              keyboardType="number-pad"
              autoComplete="one-time-code"
            />
            <TextField
              label="New password"
              value={newPassword}
              onChangeText={(value) => {
                setNewPassword(value);
                setErrors((prev) => ({ ...prev, newPassword: '' }));
                setFeedback({ message: '', tone: 'info', requestId: '' });
              }}
              error={errors.newPassword}
              disabled={submitting}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
            />
          </>
        ) : null}
        <FeedbackMessage
          message={feedback.requestId ? `${feedback.message} (Ref: ${feedback.requestId})` : feedback.message}
          tone={feedback.tone}
          style={styles.feedback}
        />
        {stage === 'request' ? (
          <View style={styles.actions}>
            <ActionButton
              loading={submitting}
              loadingLabel="Sending reset code..."
              onPress={requestRecovery}
            >
              Send reset code
            </ActionButton>
            <ActionButton
              disabled={submitting}
              onPress={() => {
                setStage('confirm');
                setErrors({});
                setResetComplete(false);
                setFeedback({ message: '', tone: 'info', requestId: '' });
              }}
              secondary
            >
              I already have a reset code
            </ActionButton>
          </View>
        ) : (
          <View style={styles.actions}>
            <ActionButton
              loading={submitting}
              loadingLabel="Updating password..."
              onPress={confirmRecovery}
            >
              Confirm new password
            </ActionButton>
            {resetComplete ? (
              <ActionButton href="/professional/sign-in" secondary>
                Go to sign in
              </ActionButton>
            ) : (
              <ActionButton
                disabled={submitting}
                onPress={() => {
                  setStage('request');
                  setErrors({});
                  setFeedback({ message: '', tone: 'info', requestId: '' });
                }}
                secondary
              >
                Request a new code
              </ActionButton>
            )}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 4,
    marginTop: 20,
  },
  actions: {
    gap: 10,
  },
  feedback: {
    marginTop: 0,
    marginBottom: 13,
  },
});
