import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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

const editableFields = ['fullName', 'trade', 'phone', 'location', 'experience'];
const labels = {
  fullName: 'Full name',
  trade: 'Trade or profession',
  phone: 'Phone',
  location: 'Area',
  experience: 'Experience',
};

export default function ProfessionalProfileScreen() {
  const theme = useProfessionalTheme();
  const {
    profile,
    setProfile,
    registrationPreviewComplete,
  } = useProfessionalProfile();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [message, setMessage] = useState('');

  function startEditing() {
    setDraft(profile);
    setMessage('');
    setEditing(true);
  }

  function savePreview() {
    if (editableFields.some((field) => !draft[field].trim())) {
      setMessage('Complete each profile field before saving this preview.');
      return;
    }

    setProfile((current) => ({ ...current, ...draft }));
    setEditing(false);
    setMessage('Preview changes are active in this session only; they were not sent to a server.');
  }

  return (
    <Screen footer={<ProfessionalTabs active="profile" />}>
      <ScreenTitle
        eyebrow="Professional"
        title="Profile"
        subtitle="Review the profile information shown to customers."
      />
      <PreviewNotice>
        {registrationPreviewComplete
          ? 'Registration details were validated and applied to this in-session profile preview. No account was created and nothing was sent to a server.'
          : 'Example profile for preview only. This is not a signed-in account and profile changes are not persisted.'}
      </PreviewNotice>

      <Surface style={styles.identity}>
        <View style={[styles.avatar, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.avatarText, { color: theme.primary }]}>
            {profile.fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={styles.identityCopy}>
          <Text style={[styles.name, { color: theme.text }]}>{profile.fullName}</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>{profile.trade}</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            {profile.location || 'Service area not added'}
          </Text>
        </View>
      </Surface>
      <Surface style={styles.categoryCard}>
        <View style={styles.categoryCopy}>
          <Text style={[styles.categoryLabel, { color: theme.textMuted }]}>Primary service category</Text>
          <Text style={[styles.categoryName, { color: theme.text }]}>
            {profile.serviceCategory || 'Not selected'}
          </Text>
        </View>
        <ActionButton href="/professional/categories" secondary>Browse</ActionButton>
      </Surface>

      <View style={styles.manageSkills}>
        <ActionButton href="/professional/skills-portfolio" secondary>
          Manage skills & portfolio
        </ActionButton>
      </View>
      <View style={styles.manageSkills}>
        <ActionButton href="/professional/verification" secondary>
          Certificates & verification
        </ActionButton>
      </View>
      <View style={styles.manageSkills}>
        <ActionButton href="/professional/history" secondary>
          History & earnings
        </ActionButton>
      </View>
      <View style={styles.manageSkills}>
        <ActionButton href="/professional/career" secondary>
          Career recommendations
        </ActionButton>
      </View>
      <View style={styles.manageSkills}>
        <ActionButton href="/professional/support" secondary>
          Help & support
        </ActionButton>
      </View>
      <View style={styles.manageSkills}>
        <ActionButton href="/professional/notifications" secondary>
          Notifications
        </ActionButton>
      </View>

      {editing ? (
        <View style={styles.form}>
          {editableFields.map((field) => (
            <TextField
              key={field}
              label={labels[field]}
              value={draft[field]}
              onChangeText={(value) => setDraft((current) => ({ ...current, [field]: value }))}
            />
          ))}
          <View style={styles.actions}>
            <ActionButton onPress={savePreview}>Save preview changes</ActionButton>
            <ActionButton
              onPress={() => {
                setDraft(profile);
                setEditing(false);
                setMessage('');
              }}
              secondary
            >
              Cancel
            </ActionButton>
          </View>
        </View>
      ) : (
        <ActionButton onPress={startEditing}>Edit profile preview</ActionButton>
      )}

      {message ? (
        <Text accessibilityLiveRegion="polite" style={[
          styles.message,
          { color: message.startsWith('Complete') ? theme.danger : theme.success },
        ]}>
          {message}
        </Text>
      ) : null}

      <View style={styles.stats}>
        <Surface style={styles.stat}>
          <Text style={[styles.statValue, { color: theme.text }]}>{profile.experience || 'Not added'}</Text>
          <Text style={[styles.statLabel, { color: theme.textMuted }]}>Experience</Text>
        </Surface>
        <Surface style={styles.stat}>
          <Text style={[styles.statValue, { color: theme.text }]}>Preview</Text>
          <Text style={[styles.statLabel, { color: theme.textMuted }]}>Profile status</Text>
        </Surface>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 18,
    marginBottom: 16,
  },
  avatar: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 29,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
  },
  identityCopy: {
    flex: 1,
    gap: 4,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  categoryCopy: {
    flex: 1,
    gap: 5,
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '800',
  },
  name: {
    fontSize: 17,
    fontWeight: '800',
  },
  detail: {
    fontSize: 13,
  },
  manageSkills: {
    marginBottom: 8,
  },
  form: {
    marginTop: 20,
  },
  actions: {
    gap: 10,
  },
  message: {
    marginTop: 13,
    fontSize: 13,
    lineHeight: 19,
  },
  stats: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
    marginBottom: 20,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 15,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 11,
    textAlign: 'center',
  },
});
