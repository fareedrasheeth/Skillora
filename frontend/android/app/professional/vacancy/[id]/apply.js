import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../../src/features/professional/ProfessionalContext.js';
import { createVacancyApplicationPreview, sampleVacancies } from '../../../../src/features/professional/career.js';

export default function ProfessionalVacancyApplicationScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const { applications, profile, setApplications } = useProfessionalProfile();
  const vacancy = typeof id === 'string'
    ? sampleVacancies.find((item) => item.id === id)
    : undefined;
  const existingApplication = applications.find((item) => item.vacancyId === vacancy?.id);
  const [motivation, setMotivation] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');

  function submitPreview() {
    const result = createVacancyApplicationPreview(
      vacancy,
      profile,
      { motivation },
      {
        id: `APP-${Date.now()}`,
        createdAt: new Date().toISOString(),
      },
    );
    if (!result.ok) {
      setErrors(result.errors);
      setMessage('');
      return;
    }

    setApplications((current) => [...current, result.application]);
    setMessage('Application saved in this preview only. It was not sent to the employer.');
  }

  return (
    <Screen>
      {vacancy ? (
        <Link
          href={{ pathname: '/professional/vacancy/[id]', params: { id: vacancy.id } }}
          asChild
        >
          <Pressable accessibilityRole="button" style={styles.back}>
            <Text style={[styles.backText, { color: theme.primary }]}>‹  Vacancy details</Text>
          </Pressable>
        </Link>
      ) : null}
      {!vacancy ? (
        <>
          <ScreenTitle title="Vacancy not found" />
          <Surface>
            <Text style={[styles.body, { color: theme.textMuted }]}>
              This opportunity is not available in the sample vacancy list.
            </Text>
            <ActionButton href="/professional/career" secondary>Browse vacancies</ActionButton>
          </Surface>
        </>
      ) : (
        <>
          <ScreenTitle title="Apply for this role" subtitle={vacancy.title} />
          <PreviewNotice>
            Preview only. Eligibility, profile data, and applications are not submitted to an employer.
          </PreviewNotice>
          {vacancy.mandatoryQualificationStatus !== 'MEETS' ? (
            <Surface style={styles.stateCard}>
              <Text style={[styles.stateTitle, { color: theme.warning }]}>Eligibility is not confirmed</Text>
              <Text style={[styles.body, { color: theme.textMuted }]}>
                The preview cannot confirm this vacancy’s mandatory requirements, so an application cannot be prepared.
              </Text>
            </Surface>
          ) : existingApplication ? (
            <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
              <Text style={[styles.stateTitle, { color: theme.primary }]}>Preview application saved</Text>
              <Text style={[styles.body, { color: theme.text }]}>
                Status: not submitted  ·  {existingApplication.id}
              </Text>
              <Text style={[styles.body, { color: theme.textMuted }]}>{existingApplication.motivation}</Text>
            </Surface>
          ) : (
            <>
              <Surface style={styles.profileCard}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Applying as</Text>
                <Text style={[styles.profileName, { color: theme.text }]}>{profile.fullName}</Text>
                <Text style={[styles.body, { color: theme.textMuted }]}>{profile.trade}  ·  {profile.location}</Text>
              </Surface>
              <Text style={[styles.label, { color: theme.textMuted }]}>Relevant experience</Text>
              <TextInput
                accessibilityLabel="Relevant experience for application"
                accessibilityHint={errors.motivation ? `Error: ${errors.motivation}` : undefined}
                maxLength={1000}
                multiline
                onChangeText={(value) => {
                  setMotivation(value);
                  setErrors({});
                }}
                placeholder="Briefly explain your relevant experience."
                placeholderTextColor={theme.textMuted}
                textAlignVertical="top"
                value={motivation}
                style={[
                  styles.input,
                  { backgroundColor: theme.surface, borderColor: errors.motivation ? theme.danger : theme.border, color: theme.text },
                ]}
              />
              {errors.eligibility ? (
                <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
                  {errors.eligibility}
                </Text>
              ) : null}
              {errors.profile ? (
                <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
                  {errors.profile}
                </Text>
              ) : null}
              {errors.motivation ? (
                <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
                  {errors.motivation}
                </Text>
              ) : null}
              {errors.form ? (
                <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
                  {errors.form}
                </Text>
              ) : null}
              <View style={styles.submit}>
                <ActionButton onPress={submitPreview}>Save application preview</ActionButton>
              </View>
            </>
          )}
          {message ? (
            <Text accessibilityLiveRegion="polite" style={[styles.message, { color: theme.primary }]}>
              {message}
            </Text>
          ) : null}
        </>
      )}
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
  body: {
    fontSize: 13,
    lineHeight: 20,
  },
  stateCard: {
    gap: 8,
    marginTop: 16,
  },
  stateTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  profileCard: {
    gap: 6,
    marginTop: 18,
  },
  label: {
    marginTop: 18,
    marginBottom: 8,
    fontSize: 12,
    fontWeight: '700',
  },
  profileName: {
    fontSize: 15,
    fontWeight: '800',
  },
  input: {
    minHeight: 130,
    paddingHorizontal: 13,
    paddingTop: 12,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 14,
  },
  error: {
    marginTop: 7,
    fontSize: 12,
  },
  submit: {
    marginTop: 20,
  },
  message: {
    marginTop: 13,
    fontSize: 12,
    lineHeight: 18,
  },
});
