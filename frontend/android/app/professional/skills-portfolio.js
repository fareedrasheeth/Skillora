import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ActionButton,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  Surface,
  TextField,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';
import { professionalCategories } from '../../src/features/professional/categories.js';
import {
  removeSkill,
  upsertSkill,
  validatePortfolioSample,
  validateSkillName,
} from '../../src/features/professional/portfolio.js';
import { getProfileSkillIds } from '../../src/features/professional/career.js';

const emptySample = {
  title: '',
  description: '',
  evidenceReference: '',
};

export default function SkillsPortfolioScreen() {
  const theme = useProfessionalTheme();
  const { profile, setProfile } = useProfessionalProfile();
  const [serviceCategory, setServiceCategory] = useState(profile.serviceCategory);
  const [skills, setSkills] = useState(profile.skills);
  const [portfolioSamples, setPortfolioSamples] = useState(profile.portfolioSamples);
  const [skillInput, setSkillInput] = useState('');
  const [editingSkill, setEditingSkill] = useState(null);
  const [skillError, setSkillError] = useState('');
  const [sampleForm, setSampleForm] = useState(emptySample);
  const [editingSampleId, setEditingSampleId] = useState(null);
  const [sampleErrors, setSampleErrors] = useState({});
  const [message, setMessage] = useState('');

  function saveSkill() {
    const error = validateSkillName(skillInput, skills, editingSkill);
    if (error) {
      setSkillError(error);
      return;
    }

    setSkills((current) => upsertSkill(current, skillInput, editingSkill));
    setSkillInput('');
    setEditingSkill(null);
    setSkillError('');
    setMessage('');
  }

  function editSkill(skill) {
    setSkillInput(skill);
    setEditingSkill(skill);
    setSkillError('');
    setMessage('');
  }

  function deleteSkill(skill) {
    setSkills((current) => removeSkill(current, skill));
    if (editingSkill === skill) {
      setSkillInput('');
      setEditingSkill(null);
      setSkillError('');
    }
    setMessage('');
  }

  function updateSampleField(field, value) {
    setSampleForm((current) => ({ ...current, [field]: value }));
    setSampleErrors((current) => ({ ...current, [field]: undefined }));
    setMessage('');
  }

  function saveSample() {
    const errors = validatePortfolioSample(sampleForm);
    setSampleErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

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
    setMessage('');
  }

  function editSample(sample) {
    setSampleForm({
      title: sample.title,
      description: sample.description,
      evidenceReference: sample.evidenceReference,
    });
    setEditingSampleId(sample.id);
    setSampleErrors({});
    setMessage('');
  }

  function deleteSample(id) {
    setPortfolioSamples((current) => current.filter((sample) => sample.id !== id));
    if (editingSampleId === id) {
      setSampleForm(emptySample);
      setEditingSampleId(null);
      setSampleErrors({});
    }
    setMessage('');
  }

  function savePreview() {
    setProfile((current) => ({
      ...current,
      serviceCategory,
      skills,
      skillIds: getProfileSkillIds(skills),
      portfolioSamples,
    }));
    setMessage('Preview changes are active in this session only; nothing was uploaded or saved to a server.');
  }

  function discardChanges() {
    setServiceCategory(profile.serviceCategory);
    setSkills(profile.skills);
    setPortfolioSamples(profile.portfolioSamples);
    setSkillInput('');
    setEditingSkill(null);
    setSkillError('');
    setSampleForm(emptySample);
    setEditingSampleId(null);
    setSampleErrors({});
    setMessage('');
  }

  return (
    <Screen footer={<ProfessionalTabs active="profile" />}>
      <ScreenTitle
        eyebrow="Professional profile"
        title="Skills & portfolio"
        subtitle="Keep your service skills and work samples together."
      />
      <PreviewNotice>
        Preview only. Skills and work samples are kept in memory for this session. Evidence links are references only; file upload and server saving are not connected.
      </PreviewNotice>

      <Text style={[styles.sectionTitle, { color: theme.text }]}>Service category</Text>
      <View style={styles.categoryList}>
        {professionalCategories.map((category) => {
          const selected = serviceCategory === category.name;
          return (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setServiceCategory(category.name)}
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
              onPress={() => editSkill(skill)}
              style={styles.smallAction}
            >
              <Text style={[styles.smallActionText, { color: theme.primary }]}>Edit</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${skill}`}
              onPress={() => deleteSkill(skill)}
              style={styles.smallAction}
            >
              <Text style={[styles.smallActionText, { color: theme.danger }]}>Remove</Text>
            </Pressable>
          </Surface>
        ))}
      </View>
      <View style={styles.editor}>
        <TextField
          label={editingSkill ? 'Edit skill' : 'Add a skill'}
          value={skillInput}
          onChangeText={(value) => {
            setSkillInput(value);
            setSkillError('');
            setMessage('');
          }}
          error={skillError}
        />
        <ActionButton onPress={saveSkill}>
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
                onPress={() => editSample(sample)}
                style={styles.smallAction}
              >
                <Text style={[styles.smallActionText, { color: theme.primary }]}>Edit</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${sample.title}`}
                onPress={() => deleteSample(sample.id)}
                style={styles.smallAction}
              >
                <Text style={[styles.smallActionText, { color: theme.danger }]}>Remove</Text>
              </Pressable>
            </View>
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
          onChangeText={(value) => updateSampleField('title', value)}
          error={sampleErrors.title}
        />
        <TextField
          label="Description"
          value={sampleForm.description}
          onChangeText={(value) => updateSampleField('description', value)}
          error={sampleErrors.description}
        />
        <TextField
          label="Evidence link (optional)"
          value={sampleForm.evidenceReference}
          onChangeText={(value) => updateSampleField('evidenceReference', value)}
          error={sampleErrors.evidenceReference}
          keyboardType="url"
          autoCapitalize="none"
        />
        <ActionButton onPress={saveSample}>
          {editingSampleId ? 'Update work sample' : 'Add work sample'}
        </ActionButton>
      </View>

      {message ? (
        <Text accessibilityLiveRegion="polite" style={[styles.message, { color: theme.success }]}>
          {message}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <ActionButton onPress={savePreview}>Save preview changes</ActionButton>
        <ActionButton onPress={discardChanges} secondary>Discard changes</ActionButton>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
    minHeight: 40,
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
    minHeight: 40,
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
  evidence: {
    fontSize: 12,
    lineHeight: 18,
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
    fontSize: 13,
    lineHeight: 19,
  },
  actions: {
    gap: 10,
    marginTop: 18,
    marginBottom: 24,
  },
});
