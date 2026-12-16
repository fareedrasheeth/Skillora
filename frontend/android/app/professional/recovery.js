import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
  Screen,
  ScreenTitle,
  TextField,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { validateRecoveryDraft } from '../../src/features/professional/auth.js';

export default function ProfessionalRecoveryScreen() {
  const theme = useProfessionalTheme();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  function requestRecovery() {
    const errors = validateRecoveryDraft({ email });
    setError(errors.email || '');
    setMessage(errors.email
      ? ''
      : 'Password recovery is not connected. No account lookup or email was attempted.');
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
        Preview form only. Do not enter a real account email; no recovery request can be sent from this app.
      </PreviewNotice>
      <View style={styles.form}>
        <TextField
          label="Email"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setError('');
            setMessage('');
          }}
          error={error}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        {message ? (
          <Text accessibilityLiveRegion="polite" style={[styles.message, { color: theme.warning }]}>
            {message}
          </Text>
        ) : null}
        <ActionButton onPress={requestRecovery}>Validate recovery form</ActionButton>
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
  message: {
    marginBottom: 13,
    fontSize: 12,
    lineHeight: 18,
  },
});
