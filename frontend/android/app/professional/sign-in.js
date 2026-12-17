import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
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
import { validateSignInDraft } from '../../src/features/professional/auth.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';

const SIGN_IN_FIELDS = ['email', 'password'];

export default function ProfessionalSignInScreen() {
  const theme = useProfessionalTheme();
  const router = useRouter();
  const { signIn, suspensionRef } = useProfessionalProfile();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ message: '', tone: 'info', requestId: '' });
  const [submitting, setSubmitting] = useState(false);
  const [accountState, setAccountState] = useState('');

  async function handleSignIn() {
    const validationErrors = validateSignInDraft({ email, password });
    setErrors(validationErrors);
    setAccountState('');
    if (Object.keys(validationErrors).length > 0) {
      setFeedback({ message: '', tone: 'info', requestId: '' });
      return;
    }

    setSubmitting(true);
    setFeedback({ message: '', tone: 'info', requestId: '' });
    try {
      await signIn({ email, password });
      setPassword('');
      router.replace('/professional');
    } catch (error) {
      const mapped = mapApiErrorToForm(error, SIGN_IN_FIELDS);
      setErrors(mapped.fieldErrors);
      if (error?.status === 401) {
        setPassword('');
      }
      if (error?.code === 'ACCOUNT_SUSPENDED' || error?.status === 423) {
        setAccountState('suspended');
      } else if (error?.status === 403) {
        setAccountState('revoked');
      } else if (error?.code === 'NETWORK_ERROR') {
        setAccountState('offline');
      }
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
      <Link href="/professional" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Today</Text>
        </Pressable>
      </Link>
      <ScreenTitle title="Welcome back" subtitle="Sign in to your professional account." />
      <PreviewNotice>
        Sign-in sends credentials to the configured Skillora API. If no backend is running locally, an explicit network error is shown instead of faking a session.
      </PreviewNotice>
      <View style={styles.form}>
        <TextField
          label="Email"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setErrors((current) => ({ ...current, email: undefined }));
            setFeedback({ message: '', tone: 'info', requestId: '' });
          }}
          error={errors.email}
          disabled={submitting}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <TextField
          label="Password"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setErrors((current) => ({ ...current, password: undefined }));
            setFeedback({ message: '', tone: 'info', requestId: '' });
          }}
          error={errors.password}
          disabled={submitting}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
        />
        <FeedbackMessage
          message={feedback.requestId ? `${feedback.message} (Ref: ${feedback.requestId})` : feedback.message}
          tone={feedback.tone}
          style={styles.feedback}
        />
        <ActionButton
          loading={submitting}
          loadingLabel="Signing in..."
          onPress={handleSignIn}
        >
          Sign in
        </ActionButton>
        {accountState === 'suspended' ? (
          <View style={styles.secondaryAction}>
            <ActionButton
              href={{
                pathname: '/professional/appeal-suspension',
                params: { email: email.trim(), ref: suspensionRef || '' },
              }}
              secondary
            >
              Appeal suspension
            </ActionButton>
          </View>
        ) : null}
        {accountState === 'revoked' ? (
          <View style={styles.secondaryAction}>
            <ActionButton href="/professional/access?state=revoked" secondary>
              View access options
            </ActionButton>
          </View>
        ) : null}
      </View>
      <View style={styles.links}>
        <Link href="/professional/access" asChild>
          <Pressable accessibilityRole="button">
            <Text style={[styles.link, { color: theme.primary }]}>Preview sign-in and access outcomes</Text>
          </Pressable>
        </Link>
        <Link href="/professional/recovery" asChild>
          <Pressable accessibilityRole="button">
            <Text style={[styles.link, { color: theme.primary }]}>Forgot password?</Text>
          </Pressable>
        </Link>
        <Link href="/professional/register" asChild>
          <Pressable accessibilityRole="button">
            <Text style={[styles.link, { color: theme.primary }]}>Create a professional account</Text>
          </Pressable>
        </Link>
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
    gap: 2,
    marginTop: 20,
  },
  feedback: {
    marginTop: 0,
    marginBottom: 13,
  },
  secondaryAction: {
    marginTop: 10,
  },
  links: {
    gap: 18,
    marginTop: 20,
  },
  link: {
    minHeight: 44,
    fontSize: 13,
    fontWeight: '700',
  },
});
