import { useEffect, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { mapApiErrorToForm } from '@skillora/shared';
import {
  ActionButton,
  FeedbackMessage,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  StatusBadge,
  Surface,
  TextField,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import {
  removeSkill,
  upsertSkill,
  validatePortfolioEvidence,
  validatePortfolioSample,
  validateSkillName,
} from '../../src/features/professional/portfolio.js';

const emptySample = {
  title: '',
  description: '',
  evidenceReference: '',
  evidenceFile: null,
};

export default function SkillsPortfolioScreen() {
  const theme = useProfessionalTheme();
  const {
    profile,
    isAuthenticated,
    categories,
    portfolioStatus,
    portfolioError,
    refreshPortfolio,
    saveSkillsAndPortfolio,
  } = useProfessionalProfile();

  const [serviceCategory, setServiceCategory] = useState(profile.serviceCategory);
  const [serviceCategoryId, setServiceCategoryId] = useState(profile.serviceCategoryId || '');
  const [skills, setSkills] = useState(profile.skills);
  const [portfolioSamples, setPortfolioSamples] = useState(profile.portfolioSamples);
  const [skillInput, setSkillInput] = useState('');
  const [editingSkill, setEditingSkill] = useState(null);
  const [skillError, setSkillError] = useState('');
  const [sampleForm, setSampleForm] = useState(emptySample);
  const [editingSampleId, setEditingSampleId] = useState(null);
  const [sampleErrors, setSampleErrors] = useState({});
  const [pageError, setPageError] = useState('');
  const [feedback, setFeedback] = useState({ message: '', tone: 'info' });
  const [saving, setSaving] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    const controller = new AbortController();
    refreshPortfolio({ signal: controller.signal })
      .then((loaded) => {
        if (!loaded) return;
        if (loaded.skills) setSkills(loaded.skills);
        if (loaded.portfolioSamples) setPortfolioSamples(loaded.portfolioSamples);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [isAuthenticated, refreshPortfolio]);

  function saveSkill() {
    const error = validateSkillName(skillInput, skills, editingSkill);
    if (error) {
      setSkillError(error);
      setFeedback({ message: '', tone: 'info' });
      return;
    }

    const action = editingSkill ? 'updated' : 'added';
    setSkills((current) => upsertSkill(current, skillInput, editingSkill));
    setSkillInput('');
    setEditingSkill(null);
    setSkillError('');
    setFeedback({
      message: `Skill ${action} to this draft. ${isAuthenticated ? 'Save changes to persist to your profile.' : 'Save preview changes to apply it to your profile.'}`,
      tone: 'success',
    });
  }

  function editSkill(skill) {
    setSkillInput(skill);
    setEditingSkill(skill);
    setSkillError('');
    setFeedback({ message: '', tone: 'info' });
  }

  function deleteSkill(skill) {
    setSkills((current) => removeSkill(current, skill));
    if (editingSkill === skill) {
      setSkillInput('');
      setEditingSkill(null);
      setSkillError('');
    }
    setFeedback({
      message: `Skill removed from this draft. ${isAuthenticated ? 'Save changes to persist to your profile.' : 'Save preview changes to apply it to your profile.'}`,
      tone: 'info',
    });
  }

  function updateSampleField(field, value) {
    setSampleForm((current) => ({ ...current, [field]: value }));
    setSampleErrors((current) => ({ ...current, [field]: undefined }));
    setFeedback({ message: '', tone: 'info' });
  }

  async function chooseSampleEvidence() {
    setPageError('');
    setFeedback({ message: '', tone: 'info' });
    setSampleErrors((current) => ({ ...current, evidenceFile: undefined }));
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
        setPageError('The file picker returned no evidence file. Please try again.');
        return;
      }

      const evidenceFile = {
        name: asset.name,
        mimeType: asset.mimeType || '',
        size: asset.size,
        uri: asset.uri,
      };
      const error = validatePortfolioEvidence(evidenceFile);
      if (error) {
        setSampleErrors((current) => ({ ...current, evidenceFile: error }));
        return;
      }

      setSampleForm((current) => ({ ...current, evidenceFile }));
      setFeedback({
        message: isAuthenticated
          ? 'Evidence selected for this work sample. Save portfolio to upload it.'
          : 'Evidence selected for this work-sample draft. It has not been uploaded.',
        tone: 'info',
      });
    } catch (error) {
      setPageError(error instanceof Error
        ? `Could not open the evidence picker: ${error.message}`
        : 'Could not open the evidence picker.');
    }
  }

  function removeSampleEvidence() {
    setSampleForm((current) => ({ ...current, evidenceFile: null }));
    setSampleErrors((current) => ({ ...current, evidenceFile: undefined }));
    setFeedback({ message: 'Evidence removed from this work-sample draft.', tone: 'info' });
  }

  function saveSample() {
    setFeedback({ message: '', tone: 'info' });
    const errors = validatePortfolioSample(sampleForm);
    setSampleErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const action = editingSampleId ? 'updated' : 'added';
    if (editingSampleId) {
      setPortfolioSamples((current) => current.map((sample) => (
        sample.id === editingSampleId ? { ...sample, ...sampleForm } : sample
      )));
    } else {
      setPortfolioSamples((current) => [
        ...current,
        { id: `${Date.now()}`, ...sampleForm },
      ]);
    }

    setSampleForm(emptySample);
    setEditingSampleId(null);
    setSampleErrors({});
    setFeedback({
      message: `Work sample ${action} to this draft. ${isAuthenticated ? 'Save changes to upload evidence and persist.' : 'Save preview changes to apply it to your profile.'}`,
      tone: 'success',
    });
  }

  function editSample(sample) {
    setSampleForm({
      title: sample.title,
      description: sample.description,
      evidenceReference: sample.evidenceReference,
      evidenceFile: sample.evidenceFile || null,
    });
    setEditingSampleId(sample.id);
    setSampleErrors({});
    setFeedback({ message: '', tone: 'info' });
  }

  function deleteSample(id) {
    setPortfolioSamples((current) => current.filter((sample) => sample.id !== id));
    if (editingSampleId === id) {
      setSampleForm(emptySample);
      setEditingSampleId(null);
      setSampleErrors({});
    }
    setFeedback({
      message: 'Work sample removed from this draft. Save changes to persist.',
      tone: 'info',
    });
  }

  async function handleSaveAll() {
    setSaving(true);
    setPageError('');
    setUploadStatusText('');
    setFeedback({ message: '', tone: 'info' });
    try {
      const result = await saveSkillsAndPortfolio({
        serviceCategory,
        serviceCategoryId,
        skills,
        portfolioSamples,
        onUploadProgress: (event) => {
          const itemLabel = `Uploading sample file ${event.sampleIndex + 1} of ${event.totalSamples}`;
          setUploadStatusText(event.retrying ? `${itemLabel} (retrying)...` : `${itemLabel}...`);
        },
      });
      setUploadStatusText('');
      setFeedback({
        message: result.mode === 'live'
          ? 'Skills and portfolio saved to your Skillora profile.'
          : 'Preview changes are active in this session only. Evidence files were not uploaded.',
        tone: 'success',
      });
    } catch (error) {
      setUploadStatusText('');
      const mapped = mapApiErrorToForm(error, ['skills', 'portfolioSamples', 'serviceCategory']);
      setPageError(mapped.requestId ? `${mapped.formError} (Ref: ${mapped.requestId})` : mapped.formError);
    } finally {
      setSaving(false);
    }
  }

  function discardChanges() {
    setServiceCategory(profile.serviceCategory);
    setServiceCategoryId(profile.serviceCategoryId || '');
    setSkills(profile.skills);
    setPortfolioSamples(profile.portfolioSamples);
    setSkillInput('');
    setEditingSkill(null);
    setSkillError('');
    setSampleForm(emptySample);
    setEditingSampleId(null);
    setSampleErrors({});
    setPageError('');
    setUploadStatusText('');
    setFeedback({
      message: 'Unsaved skills, category, and work-sample changes were discarded.',
      tone: 'info',
    });
  }

  return (
    <Screen footer={<ProfessionalTabs active="profile" />}>
      <View style={styles.headerRow}>
        <View style={styles.headerTitleWrap}>
          <ScreenTitle
            eyebrow="Professional profile"
            title="Skills & portfolio"
            subtitle="Keep your canonical skills and work samples together."
          />
        </View>
        <StatusBadge
          label={isAuthenticated ? 'LIVE' : 'PREVIEW'}
          tone={isAuthenticated ? 'success' : 'neutral'}
        />
      </View>

      <PreviewNotice>
        {isAuthenticated
          ? 'Signed in. Skills, category, and work-sample evidence files upload and persist to the Skillora API when you save.'
          : 'Preview only. Skills and work samples stay in memory for this session. Sign in to upload evidence files and persist your portfolio.'}
      </PreviewNotice>

      {isAuthenticated && portfolioStatus === 'loading' ? (
        <View style={styles.syncRow}>
          <ActivityIndicator color={theme.primary} size="small" />
          <Text style={[styles.count, { color: theme.textMuted }]}>Loading skills and portfolio...</Text>
        </View>
      ) : null}

      {isAuthenticated && portfolioStatus === 'error' && !saving ? (
        <View style={styles.retryBox}>
          <FeedbackMessage message={portfolioError} tone="danger" style={styles.inlineFeedback} />
          <ActionButton onPress={() => refreshPortfolio().catch(() => {})} secondary>
            Retry loading portfolio
          </ActionButton>
        </View>
      ) : null}

      <Text style={[styles.sectionTitle, { color: theme.text }]}>Service category</Text>
      <View style={styles.categoryList}>
        {categories.map((category) => {
          const selected = serviceCategory === category.name || serviceCategoryId === category.id;
          return (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled: saving }}
              disabled={saving}
              onPress={() => {
                setServiceCategory(category.name);
                setServiceCategoryId(category.id);
                setFeedback({ message: '', tone: 'info' });
              }}
              style={[
                styles.categoryOption,
                {
                  backgroundColor: selected ? theme.primary : theme.surface,
                  borderColor: selected ? theme.primary : theme.border,
                },
              ]}
            >
              <Text style={[
                styles.categoryText,
                { color: selected ? theme.onPrimary : theme.text },
              ]}>
                {category.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Skills</Text>
        <Text style={[styles.count, { color: theme.textMuted }]}>{skills.length} listed</Text>
      </View>
      <View style={styles.skillList}>
        {skills.map((skill) => (
          <Surface key={skill} style={styles.skillRow}>
            <Text style={[styles.skillName, { color: theme.text }]}>{skill}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Edit ${skill}`}
              disabled={saving}
              onPress={() => editSkill(skill)}
              style={styles.smallAction}
            >
              <Text style={[styles.smallActionText, { color: theme.primary }]}>Edit</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${skill}`}
              disabled={saving}
              onPress={() => deleteSkill(skill)}
              style={styles.smallAction}
            >
              <Text style={[styles.smallActionText, { color: theme.danger }]}>Remove</Text>
            </Pressable>
          </Surface>
        ))}
        {skills.length === 0 ? (
          <Surface>
            <Text style={[styles.sampleDescription, { color: theme.textMuted }]}>
              No skills listed yet. Add a skill below.
            </Text>
          </Surface>
        ) : null}
      </View>
      <View style={styles.editor}>
        <TextField
          label={editingSkill ? 'Edit skill' : 'Add a skill'}
          value={skillInput}
          disabled={saving}
          onChangeText={(value) => {
            setSkillInput(value);
            setSkillError('');
            setFeedback({ message: '', tone: 'info' });
          }}
          error={skillError}
        />
        <ActionButton disabled={saving} onPress={saveSkill}>
          {editingSkill ? 'Update skill' : 'Add skill'}
        </ActionButton>
      </View>

      <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Work samples</Text>
        <Text style={[styles.count, { color: theme.textMuted }]}>{portfolioSamples.length} listed</Text>
      </View>
      <View style={styles.sampleList}>
        {portfolioSamples.map((sample) => (
          <Surface key={sample.id} style={styles.sampleCard}>
            <Text style={[styles.sampleTitle, { color: theme.text }]}>{sample.title}</Text>
            <Text style={[styles.sampleDescription, { color: theme.textMuted }]}>
              {sample.description}
            </Text>
            {sample.evidenceReference ? (
              <Text style={[styles.evidence, { color: theme.accent }]}>
                Evidence link: {sample.evidenceReference}
              </Text>
            ) : null}
            <View style={styles.sampleActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Edit ${sample.title}`}
                disabled={saving}
                onPress={() => editSample(sample)}
                style={styles.smallAction}
              >
                <Text style={[styles.smallActionText, { color: theme.primary }]}>Edit</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${sample.title}`}
                disabled={saving}
                onPress={() => deleteSample(sample.id)}
                style={styles.smallAction}
              >
                <Text style={[styles.smallActionText, { color: theme.danger }]}>Remove</Text>
              </Pressable>
            </View>
            {sample.evidenceFile ? (
              <Text style={[styles.evidence, { color: theme.accent }]}>
                Evidence file: {sample.evidenceFile.name}
                {typeof sample.evidenceFile.size === 'number'
                  ? ` · ${Math.ceil(sample.evidenceFile.size / 1024)} KB`
                  : ''}
                {sample.evidenceFileId || sample.evidenceFile.fileId ? ' · Uploaded' : ''}
              </Text>
            ) : null}
          </Surface>
        ))}
        {portfolioSamples.length === 0 ? (
          <Surface>
            <Text style={[styles.sampleDescription, { color: theme.textMuted }]}>
              No work samples yet. Add one below.
            </Text>
          </Surface>
        ) : null}
      </View>

      <View style={styles.editor}>
        <Text style={[styles.formTitle, { color: theme.text }]}>
          {editingSampleId ? 'Edit work sample' : 'Add a work sample'}
        </Text>
        <TextField
          label="Sample title"
          value={sampleForm.title}
          disabled={saving}
          onChangeText={(value) => updateSampleField('title', value)}
          error={sampleErrors.title}
        />
        <TextField
          label="Description"
          value={sampleForm.description}
          disabled={saving}
          onChangeText={(value) => updateSampleField('description', value)}
          error={sampleErrors.description}
        />
        <TextField
          label="Evidence link (optional)"
          value={sampleForm.evidenceReference}
          disabled={saving}
          onChangeText={(value) => updateSampleField('evidenceReference', value)}
          error={sampleErrors.evidenceReference}
          keyboardType="url"
          autoCapitalize="none"
        />
        <Text style={[styles.evidenceLabel, { color: theme.textMuted }]}>
          Supporting file (optional)
        </Text>
        <Surface style={styles.evidenceRow}>
          <View style={styles.evidenceCopy}>
            <Text style={[styles.evidenceName, { color: theme.text }]}>
              {sampleForm.evidenceFile?.name || 'No evidence file selected'}
            </Text>
            <Text style={[styles.sampleDescription, { color: theme.textMuted }]}>
              {sampleForm.evidenceFile
                ? (sampleForm.evidenceFile.fileId
                  ? 'Uploaded to your Skillora portfolio'
                  : (isAuthenticated
                    ? 'Ready to upload when you save'
                    : 'Selected on this device only; not uploaded'))
                : 'Choose a PDF, JPG, or PNG file smaller than 10 MB'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={sampleForm.evidenceFile ? 'Replace work-sample evidence' : 'Choose work-sample evidence'}
            disabled={saving}
            onPress={chooseSampleEvidence}
            style={styles.smallAction}
          >
            <Text style={[styles.smallActionText, { color: theme.primary }]}>
              {sampleForm.evidenceFile ? 'Replace' : 'Choose'}
            </Text>
          </Pressable>
          {sampleForm.evidenceFile ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove work-sample evidence"
              disabled={saving}
              onPress={removeSampleEvidence}
              style={styles.smallAction}
            >
              <Text style={[styles.smallActionText, { color: theme.danger }]}>Remove</Text>
            </Pressable>
          ) : null}
        </Surface>
        {sampleErrors.evidenceFile ? (
          <Text accessibilityLiveRegion="polite" style={[styles.fieldError, { color: theme.danger }]}>
            {sampleErrors.evidenceFile}
          </Text>
        ) : null}
        <ActionButton disabled={saving} onPress={saveSample}>
          {editingSampleId ? 'Update work sample' : 'Add work sample'}
        </ActionButton>
      </View>

      {uploadStatusText ? (
        <FeedbackMessage message={uploadStatusText} tone="info" style={styles.message} />
      ) : null}
      {pageError ? (
        <FeedbackMessage message={pageError} tone="danger" style={styles.message} />
      ) : null}
      {feedback.message ? (
        <FeedbackMessage message={feedback.message} tone={feedback.tone} style={styles.message} />
      ) : null}
      <View style={styles.actions}>
        <ActionButton
          loading={saving}
          loadingLabel={uploadStatusText || 'Saving skills & portfolio...'}
          onPress={handleSaveAll}
        >
          {isAuthenticated ? 'Save skills & portfolio' : 'Save preview changes'}
        </ActionButton>
        <ActionButton disabled={saving} onPress={discardChanges} secondary>
          Discard changes
        </ActionButton>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTitleWrap: {
    flex: 1,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  retryBox: {
    gap: 8,
    marginTop: 12,
  },
  inlineFeedback: {
    marginTop: 0,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 10,
  },
  sectionTitle: {
    marginTop: 22,
    marginBottom: 10,
    fontSize: 16,
    fontWeight: '800',
  },
  count: {
    fontSize: 12,
    fontWeight: '600',
  },
  categoryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryOption: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 20,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '700',
  },
  skillList: {
    gap: 8,
  },
  skillRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  skillName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  smallAction: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  smallActionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  editor: {
    marginTop: 18,
  },
  sampleList: {
    gap: 10,
  },
  sampleCard: {
    gap: 7,
  },
  sampleTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  sampleDescription: {
    fontSize: 13,
    lineHeight: 19,
  },
  evidenceLabel: {
    marginBottom: 7,
    fontSize: 13,
    fontWeight: '600',
  },
  evidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  evidenceCopy: {
    flex: 1,
    gap: 4,
  },
  evidenceName: {
    fontSize: 12,
    fontWeight: '700',
  },
  evidence: {
    fontSize: 12,
    lineHeight: 18,
  },
  fieldError: {
    marginTop: 6,
    marginBottom: 10,
    fontSize: 12,
    lineHeight: 17,
  },
  sampleActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 2,
  },
  formTitle: {
    marginBottom: 14,
    fontSize: 16,
    fontWeight: '800',
  },
  message: {
    marginTop: 16,
  },
  actions: {
    gap: 10,
    marginTop: 18,
    marginBottom: 24,
  },
});
