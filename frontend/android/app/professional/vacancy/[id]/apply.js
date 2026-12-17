import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { mapApiErrorToForm } from '@skillora/shared';
import {
  ActionButton,
  FeedbackMessage,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../../src/features/professional/ProfessionalContext.js';

export default function ProfessionalVacancyApplicationScreen() {
  const theme = useProfessionalTheme();
  const { id } = useLocalSearchParams();
  const {
    isAuthenticated,
    applications,
    profile,
    vacancies,
    submitVacancyApplication,
  } = useProfessionalProfile();
  const vacancy = typeof id === 'string'
    ? vacancies.find((item) => item.id === id)
    : undefined;
  const existingApplication = applications.find((item) => item.vacancyId === vacancy?.id);
  const [motivation, setMotivation] = useState('');
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ message: '', tone: 'info' });
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setSubmitting(true);
    setErrors({});
    setFeedback({ message: '', tone: 'info' });
    try {
      const result = await submitVacancyApplication({ vacancy, motivation });
      if (!result.ok) {
        setErrors(result.errors || {});
        return;
      }
      setFeedback({
        message: result.mode === 'live'
          ? 'Application submitted to the employer.'
          : 'Application saved in this preview only. It was not sent to the employer.',
        tone: 'success',
      });
    } catch (error) {
      const mapped = mapApiErrorToForm(error, ['motivation']);
      setErrors(mapped.fieldErrors);
      setFeedback({
        message: mapped.requestId ? `${mapped.formError} (Ref: ${mapped.requestId})` : mapped.formError,
        tone: 'danger',
      });
    } finally {
      setSubmitting(false);
    }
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
              This opportunity is not available.
            </Text>
            <ActionButton href="/professional/career" secondary>Browse vacancies</ActionButton>
          </Surface>
        </>
      ) : (
        <>
          <ScreenTitle title="Apply for this role" subtitle={vacancy.title} />
          <PreviewNotice>
            {isAuthenticated
              ? 'Your professional profile and experience summary will be submitted to the verified employer.'
              : 'Preview only. Eligibility, profile data, and applications are not submitted to an employer.'}
          </PreviewNotice>
          {vacancy.mandatoryQualificationStatus !== 'MEETS' ? (
            <Surface style={styles.stateCard}>
              <Text style={[styles.stateTitle, { color: theme.warning }]}>Eligibility is not confirmed</Text>
              <Text style={[styles.body, { color: theme.textMuted }]}>
                Mandatory requirements could not be confirmed for this vacancy, so an application cannot be submitted.
              </Text>
            </Surface>
          ) : existingApplication ? (
            <Surface style={[styles.stateCard, { backgroundColor: theme.surfaceMuted }]}>
              <Text style={[styles.stateTitle, { color: theme.primary }]}>
                {existingApplication.status === 'PREVIEW_NOT_SUBMITTED'
                  ? 'Preview application saved'
                  : 'Application submitted'}
              </Text>
              <Text style={[styles.body, { color: theme.text }]}>
                Status: {existingApplication.status === 'PREVIEW_NOT_SUBMITTED' ? 'not submitted' : existingApplication.status}  ·  {existingApplication.id}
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
                editable={!submitting}
                maxLength={1000}
                multiline
                onChangeText={(value) => {
                  setMotivation(value);
                  setErrors({});
                  setFeedback({ message: '', tone: 'info' });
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
                <ActionButton
                  loading={submitting}
                  loadingLabel="Submitting application..."
                  onPress={handleSubmit}
                >
                  {isAuthenticated ? 'Submit application' : 'Save application preview'}
                </ActionButton>
              </View>
            </>
          )}
          <FeedbackMessage message={feedback.message} tone={feedback.tone} />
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
});
