import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { mapApiErrorToForm } from '@skillora/shared';
import {
  ActionButton,
  FeedbackMessage,
  PreviewNotice,
  Screen,
  ScreenTitle,
  TextField,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { validateRecoveryDraft } from '../../src/features/professional/auth.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';

export default function ProfessionalRecoveryScreen() {
  const theme = useProfessionalTheme();
  const { requestPasswordRecovery } = useProfessionalProfile();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ message: '', tone: 'info', requestId: '' });
  const [submitting, setSubmitting] = useState(false);

  async function requestRecovery() {
    const errors = validateRecoveryDraft({ email });
    if (errors.email) {
      setError(errors.email);
      setFeedback({ message: '', tone: 'info', requestId: '' });
      return;
    }

    setError('');
    setSubmitting(true);
    setFeedback({ message: '', tone: 'info', requestId: '' });
    try {
      await requestPasswordRecovery({ email });
      setFeedback({
        message: 'If an account matches this email, a password reset link has been sent.',
        tone: 'success',
        requestId: '',
      });
    } catch (requestError) {
      const mapped = mapApiErrorToForm(requestError, ['email']);
      setError(mapped.fieldErrors.email || '');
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
      <Link href="/professional/sign-in" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Sign in</Text>
        </Pressable>
      </Link>
      <ScreenTitle title="Reset your password" subtitle="Enter your account email to request a reset link." />
      <PreviewNotice>
        Submits a password reset request to the configured Skillora API without creating a session.
      </PreviewNotice>
      <View style={styles.form}>
        <TextField
          label="Email"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setError('');
            setFeedback({ message: '', tone: 'info', requestId: '' });
          }}
          error={error}
          disabled={submitting}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <FeedbackMessage
          message={feedback.requestId ? `${feedback.message} (Ref: ${feedback.requestId})` : feedback.message}
          tone={feedback.tone}
          style={styles.feedback}
        />
        <ActionButton
          loading={submitting}
          loadingLabel="Sending reset link..."
          onPress={requestRecovery}
        >
          Send reset link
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
    gap: 4,
    marginTop: 20,
  },
  feedback: {
    marginTop: 0,
    marginBottom: 13,
  },
});
