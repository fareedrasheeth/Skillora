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
import { validateSignInDraft } from '../../src/features/professional/auth.js';

export default function ProfessionalSignInScreen() {
  const theme = useProfessionalTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');

  function signIn() {
    const validationErrors = validateSignInDraft({ email, password });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setMessage('');
      return;
    }

    setPassword('');
    setMessage('Sign-in is unavailable in this preview. No credentials were sent and no session was created.');
  }

  return (
    <Screen>
      <Link href="/professional" asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Today preview</Text>
        </Pressable>
      </Link>
      <ScreenTitle title="Welcome back" subtitle="Sign in to your professional account." />
      <PreviewNotice>
        Preview form only. Authentication is not connected; do not enter a real password.
      </PreviewNotice>
      <View style={styles.form}>
        <TextField
          label="Email"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setErrors((current) => ({ ...current, email: undefined }));
            setMessage('');
          }}
          error={errors.email}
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
            setMessage('');
          }}
          error={errors.password}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
        />
        {message ? (
          <Text accessibilityLiveRegion="polite" style={[styles.message, { color: theme.warning }]}>
            {message}
          </Text>
        ) : null}
        <ActionButton onPress={signIn}>Sign in</ActionButton>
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
  message: {
    marginBottom: 13,
    fontSize: 12,
    lineHeight: 18,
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
