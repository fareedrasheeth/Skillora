import { useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
  RouteFallback,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../../../src/features/professional/ProfessionalContext.js';
import { formatLkr } from '../../../../src/features/professional/quotes.js';
import { submitWorkCompletionPreview } from '../../../../src/features/professional/workOrders.js';

export default function ProfessionalCompleteWorkScreen() {
  const theme = useProfessionalTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { workOrders, setWorkOrders } = useProfessionalProfile();
  const workOrder = typeof id === 'string'
    ? workOrders.find((item) => item.id === id)
    : undefined;
  const correctionRequested = workOrder?.status === 'CORRECTION_REQUESTED';
  const previousSubmission = correctionRequested ? workOrder.completionSubmission : null;
  const [summary, setSummary] = useState(previousSubmission?.summary || '');
  const [partsUsed, setPartsUsed] = useState(previousSubmission?.partsUsed || '');
  const [evidence, setEvidence] = useState(previousSubmission?.evidence || null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');

  async function chooseEvidence() {
    setErrors({});
    setMessage('');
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
      if (!asset) {
        setMessage('The file picker returned no evidence file. Try again.');
        return;
      }
      setEvidence({
        name: asset.name,
        mimeType: asset.mimeType || '',
        size: asset.size,
        uri: asset.uri,
      });
    } catch (error) {
      setMessage(error instanceof Error
        ? `Could not open the evidence picker: ${error.message}`
        : 'Could not open the evidence picker.');
    }
  }

  function submitPreview() {
    const result = submitWorkCompletionPreview(
      workOrder,
      { summary, partsUsed },
      evidence,
      new Date().toISOString(),
    );
    if (!result.ok) {
      setErrors(result.errors || {});
      setMessage(result.error || '');
      return;
    }

    setWorkOrders((current) => current.map((item) => (
      item.id === result.workOrder.id ? result.workOrder : item
    )));
    router.replace({
      pathname: '/professional/work-order/[id]',
      params: { id: result.workOrder.id },
    });
  }

  if (!workOrder) {
    return (
      <RouteFallback
        title="Work order not found"
        message="This work order is not available in the current preview."
        href="/professional/work-orders"
        actionLabel="Back to work orders"
      />
    );
  }

  if (workOrder.status !== 'IN_PROGRESS' && !correctionRequested) {
    return (
      <RouteFallback
        title="Submission is not available"
        message="This work order is not ready for a new completion submission. Check its current review status."
        href={{ pathname: '/professional/work-order/[id]', params: { id: workOrder.id } }}
        actionLabel="View work order status"
      />
    );
  }

  return (
    <Screen>
      <Link href={{ pathname: '/professional/work-order/[id]', params: { id: workOrder.id } }} asChild>
        <Pressable accessibilityRole="button" style={styles.back}>
          <Text style={[styles.backText, { color: theme.primary }]}>‹  Work order</Text>
        </Pressable>
      </Link>
      <ScreenTitle
        title={correctionRequested ? 'Update completed work' : 'Submit completed work'}
        subtitle={workOrder.title}
      />
      <PreviewNotice>
        Preview only. Evidence stays on this device for the current app session and is not uploaded or shared.
      </PreviewNotice>

      {correctionRequested ? (
        <Surface style={[styles.correctionCard, { backgroundColor: theme.dangerSurface }]}>
          <Text style={[styles.correctionTitle, { color: theme.danger }]}>Correction requested</Text>
          <Text style={[styles.detail, { color: theme.text }]}>
            {previousSubmission?.correctionRequest
              || 'Review the requested changes, update the work details or evidence, and resubmit.'}
          </Text>
        </Surface>
      ) : null}

      <Text style={[styles.label, { color: theme.textMuted }]}>Work performed</Text>
      <TextInput
        accessibilityLabel="Work performed"
        accessibilityHint={errors.summary ? `Error: ${errors.summary}` : undefined}
        maxLength={500}
        multiline
        onChangeText={(value) => {
          setSummary(value);
          setErrors((current) => ({ ...current, summary: undefined }));
          setMessage('');
        }}
        placeholder="Describe the work completed"
        placeholderTextColor={theme.textMuted}
        textAlignVertical="top"
        value={summary}
        style={[styles.input, styles.multiline, { backgroundColor: theme.surface, borderColor: errors.summary ? theme.danger : theme.border, color: theme.text }]}
      />
      {errors.summary ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {errors.summary}
        </Text>
      ) : null}

      <Text style={[styles.label, { color: theme.textMuted }]}>Evidence</Text>
      <Surface style={styles.evidenceRow}>
        <View style={styles.evidenceCopy}>
          <Text style={[styles.evidenceName, { color: theme.text }]}>
            {evidence?.name || 'No evidence selected'}
          </Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            {evidence ? 'Local sample reference · not uploaded' : 'Choose a PDF, JPG, or PNG file'}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={evidence ? 'Replace completion evidence file' : 'Choose completion evidence file'}
          onPress={chooseEvidence}
          style={styles.choose}
        >
          <Text style={[styles.chooseText, { color: theme.primary }]}>{evidence ? 'Replace' : 'Choose'}</Text>
        </Pressable>
      </Surface>
      {errors.evidence ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {errors.evidence}
        </Text>
      ) : null}

      <Text style={[styles.label, { color: theme.textMuted }]}>Parts used</Text>
      <TextInput
        accessibilityLabel="Parts used"
        accessibilityHint={errors.partsUsed ? `Error: ${errors.partsUsed}` : undefined}
        maxLength={500}
        onChangeText={(value) => {
          setPartsUsed(value);
          setErrors((current) => ({ ...current, partsUsed: undefined }));
          setMessage('');
        }}
        placeholder="Optional parts and materials"
        placeholderTextColor={theme.textMuted}
        value={partsUsed}
        style={[styles.input, { backgroundColor: theme.surface, borderColor: errors.partsUsed ? theme.danger : theme.border, color: theme.text }]}
      />
      {errors.partsUsed ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {errors.partsUsed}
        </Text>
      ) : null}

      <Surface style={[styles.totalCard, { backgroundColor: theme.surfaceMuted }]}>
        <Text style={[styles.detail, { color: theme.textMuted }]}>Agreed total</Text>
        <Text style={[styles.total, { color: theme.text }]}>
          {formatLkr(workOrder.acceptedQuote.total)}
        </Text>
      </Surface>
      <Surface style={[styles.reviewCard, { backgroundColor: theme.surfaceMuted }]}>
        <Text style={[styles.reviewTitle, { color: theme.success }]}>Customer review</Text>
        <Text style={[styles.detail, { color: theme.text }]}>
          In the live workflow, the customer reviews submitted evidence and confirms completion.
        </Text>
      </Surface>
      {errors.form ? (
        <Text accessibilityLiveRegion="polite" style={[styles.error, { color: theme.danger }]}>
          {errors.form}
        </Text>
      ) : null}
      {message ? (
        <Text accessibilityLiveRegion="polite" style={[styles.message, { color: theme.danger }]}>
          {message}
        </Text>
      ) : null}
      <View style={styles.submit}>
        <ActionButton onPress={submitPreview}>
          {correctionRequested ? 'Prepare corrected preview submission' : 'Prepare preview submission'}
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
  label: {
    marginTop: 17,
    marginBottom: 7,
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 14,
  },
  multiline: {
    minHeight: 100,
    paddingTop: 11,
  },
  evidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  evidenceCopy: {
    flex: 1,
    gap: 4,
  },
  evidenceName: {
    fontSize: 13,
    fontWeight: '700',
  },
  detail: {
    fontSize: 12,
    lineHeight: 18,
  },
  choose: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  chooseText: {
    fontSize: 12,
    fontWeight: '700',
  },
  error: {
    marginTop: 5,
    fontSize: 12,
    lineHeight: 17,
  },
  totalCard: {
    gap: 5,
    marginTop: 18,
  },
  total: {
    fontSize: 18,
    fontWeight: '800',
  },
  reviewCard: {
    gap: 7,
    marginTop: 14,
  },
  reviewTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  correctionCard: {
    gap: 7,
    marginTop: 16,
  },
  correctionTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  message: {
    marginTop: 13,
    fontSize: 12,
    lineHeight: 18,
  },
  submit: {
    marginTop: 20,
    marginBottom: 14,
  },
});
