import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { ActionButton, PreviewNotice, Screen, ScreenTitle, TextField, useProfessionalTheme } from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import { createRegistrationPreviewProfile } from '../../src/features/professional/validation.js';

const emptyForm = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  trade: '',
};

export default function ProfessionalRegistrationScreen() {
  const theme = useProfessionalTheme();
  const router = useRouter();
  const {
    setProfile,
    setVerification,
    setRegistrationPreviewComplete,
  } = useProfessionalProfile();
  const [form, setForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submissionMessage, setSubmissionMessage] = useState('');

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setSubmissionMessage('');
  }

  function handleSubmit() {
    const result = createRegistrationPreviewProfile(form);
    if (!result.ok) {
      setFieldErrors(result.errors);
      setSubmissionMessage('');
      return;
    }

    setProfile(result.profile);
    setVerification(result.profile.verification);
    setRegistrationPreviewComplete(true);
    setForm(emptyForm);
    router.replace('/professional/profile');
  }

  return (
    <Screen>
      <Link href="/professional" asChild>
        <Pressable accessibilityRole="button" style={styles.backLink}>
          <Text style={[styles.backText, { color: theme.primary }]}>Back to Today preview</Text>
        </Pressable>
      </Link>

      <ScreenTitle
        eyebrow="Professional account"
        title="Create your account"
        subtitle="Add your details to start setting up your professional profile."
      />
      <PreviewNotice>
        Preview only. The registration API is not available in this repository, so this form will not create an account or send your password.
      </PreviewNotice>

      <View style={styles.form}>
        <TextField
          label="Full name"
          value={form.fullName}
          onChangeText={(value) => updateField('fullName', value)}
          error={fieldErrors.fullName}
          autoComplete="name"
        />
        <TextField
          label="Email"
          value={form.email}
          onChangeText={(value) => updateField('email', value)}
          error={fieldErrors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <TextField
          label="Phone"
          value={form.phone}
          onChangeText={(value) => updateField('phone', value)}
          error={fieldErrors.phone}
          keyboardType="phone-pad"
          autoComplete="tel"
        />
        <TextField
          label="Password"
          value={form.password}
          onChangeText={(value) => updateField('password', value)}
          error={fieldErrors.password}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
        />
        <TextField
          label="Trade or profession"
          value={form.trade}
          onChangeText={(value) => updateField('trade', value)}
          error={fieldErrors.trade}
        />

        {submissionMessage ? (
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.submissionMessage, { color: theme.danger }]}
          >
            {submissionMessage}
          </Text>
        ) : null}
        <ActionButton onPress={handleSubmit}>Continue to profile setup</ActionButton>
        <Link href="/professional/sign-in" asChild>
          <Pressable accessibilityRole="button" style={styles.signInLink}>
            <Text style={[styles.backText, { color: theme.primary }]}>Already have an account? Sign in</Text>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backLink: {
    minHeight: 42,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  form: {
    marginTop: 20,
  },
  submissionMessage: {
    marginTop: 0,
    marginBottom: 16,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  signInLink: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
});
