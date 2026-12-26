import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { mapApiErrorToForm } from '@skillora/shared';
import {
  ActionButton,
  FeedbackMessage,
  DesignRow,
  HeaderAction,
  PreviewNotice,
  ProfessionalTabs,
  Screen,
  ScreenTitle,
  TextField,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import {
  PROFILE_EDITABLE_FIELDS,
  validateProfessionalProfileDraft,
} from '../../src/features/professional/profile.js';
import { calculateEarningsSummary } from '../../src/features/professional/completedJobs.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';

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
    completedJobs,
    earningsData,
    profile,
    isAuthenticated,
    profileStatus,
    profileError,
    refreshProfile,
    saveProfile,
    registrationPreviewComplete,
  } = useProfessionalProfile();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [fieldErrors, setFieldErrors] = useState({});
  const [feedback, setFeedback] = useState({ message: '', tone: 'info' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      return undefined;
    }

    const controller = new AbortController();
    refreshProfile({ signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, [isAuthenticated, refreshProfile]);

  function startEditing() {
    setDraft(profile);
    setFieldErrors({});
    setFeedback({ message: '', tone: 'info' });
    setEditing(true);
  }

  function updateDraftField(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setFeedback({ message: '', tone: 'info' });
  }

  async function handleSave() {
    const validationErrors = validateProfessionalProfileDraft(draft);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setFeedback({
        message: 'Complete each highlighted profile field before saving.',
        tone: 'danger',
      });
      return;
    }

    setSaving(true);
    setFieldErrors({});
    setFeedback({ message: '', tone: 'info' });
    try {
      const result = await saveProfile(draft);
      setEditing(false);
      setFeedback({
        message: result.mode === 'live'
          ? 'Profile updated and saved to your Skillora account.'
          : 'Preview changes are active in this session only; sign in to persist them to the server.',
        tone: 'success',
      });
    } catch (error) {
      const mapped = mapApiErrorToForm(error, PROFILE_EDITABLE_FIELDS);
      setFieldErrors(mapped.fieldErrors);
      setFeedback({
        message: mapped.requestId ? `${mapped.formError} (Ref: ${mapped.requestId})` : mapped.formError,
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  }

  const metrics = isAuthenticated ? earningsData?.summary : calculateEarningsSummary(completedJobs);
  const initials = String(profile.fullName || 'PR')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Screen footer={<ProfessionalTabs active="profile" />}>
      <ScreenTitle title="Profile" />
      <PreviewNotice>
        {isAuthenticated
          ? 'Signed in. Profile edits are validated and saved via the Skillora backend.'
          : registrationPreviewComplete
            ? 'Registration details were validated and applied to this in-session profile preview. No live session exists and changes are not persisted.'
            : 'Example profile for preview only. Sign in to load and persist live profile data.'}
      </PreviewNotice>

      {isAuthenticated && profileStatus === 'error' && !editing ? (
        <View style={styles.retryRow}>
          <FeedbackMessage message={profileError} tone="danger" style={styles.inlineFeedback} />
          <ActionButton onPress={() => refreshProfile().catch(() => {})} secondary>
            Retry loading profile
          </ActionButton>
        </View>
      ) : null}

      <View style={styles.identity}>
        <View style={[styles.avatar, { backgroundColor: theme.successSurface }]}>
          <Text style={[styles.avatarText, { color: theme.success }]}>{initials || 'PR'}</Text>
        </View>
        <View style={styles.identityCopy}>
          <Text style={[styles.name, { color: theme.text }]}>{profile.fullName}</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>{profile.trade}</Text>
          <Text style={[styles.detail, { color: theme.textMuted }]}>
            {profile.location || 'Service area not added'}
          </Text>
        </View>
        <HeaderAction icon="edit" label="Edit profile" onPress={startEditing} />
      </View>

      {editing ? (
        <View style={styles.form}>
          {PROFILE_EDITABLE_FIELDS.map((field) => (
            <TextField
              key={field}
              label={labels[field]}
              value={draft[field] || ''}
              error={fieldErrors[field]}
              disabled={saving}
              keyboardType={field === 'phone' ? 'phone-pad' : 'default'}
              onChangeText={(value) => updateDraftField(field, value)}
            />
          ))}
          <View style={styles.actions}>
            <ActionButton
              loading={saving}
              loadingLabel="Saving profile..."
              onPress={handleSave}
            >
              {isAuthenticated ? 'Save profile' : 'Save preview changes'}
            </ActionButton>
            <ActionButton
              disabled={saving}
              onPress={() => {
                setDraft(profile);
                setFieldErrors({});
                setEditing(false);
                setFeedback({ message: '', tone: 'info' });
              }}
              secondary
            >
              Cancel
            </ActionButton>
          </View>
        </View>
      ) : null}


      <View style={[styles.stats, { backgroundColor: theme.surfaceMuted }]}>
        {[
          [metrics?.ratingCount ?? '—', 'Reviews'],
          [Number.isFinite(metrics?.averageRating) ? metrics.averageRating.toFixed(1) : '—', 'Rating'],
          [profile.experience || '—', 'Experience'],
        ].map(([value, label]) => (
          <View key={label} style={styles.stat}>
            <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>{label}</Text>
          </View>
        ))}
      </View>

      <DesignRow href="/professional/categories" title="Service category"
        detail={profile.serviceCategory || 'Not selected'} icon="tool" />

      <View style={styles.manageSkills}>
        <DesignRow href="/professional/skills-portfolio" title="Skills & portfolio" detail="Certificates and work samples" icon="tool" />
        <DesignRow href="/professional/verification" title="Verification" detail="Review your documents" icon="verification" tone="green" />
        <DesignRow href="/professional/history" title="History & earnings" detail="Completed work and ratings" icon="jobs" tone="teal" />
        <DesignRow href="/professional/career" title="Career" detail="Explore opportunities" icon="career" />
        <DesignRow href="/professional/support" title="Help centre" detail="Tickets and guidance" icon="help" tone="amber" />
        <DesignRow href="/professional/notifications" title="Notifications" detail="Your workspace updates" icon="bell" />
      </View>

      <FeedbackMessage message={feedback.message} tone={feedback.tone} />


    </Screen>
  );
}

const styles = StyleSheet.create({
  retryRow: {
    gap: 8,
    marginTop: 12,
  },
  inlineFeedback: {
    marginTop: 0,
  },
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
    marginBottom: 16,
  },
  form: {
    marginTop: 20,
  },
  actions: {
    gap: 10,
  },
  stats: {
    flexDirection: 'row',
    borderRadius: 16,
    paddingVertical: 8,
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
