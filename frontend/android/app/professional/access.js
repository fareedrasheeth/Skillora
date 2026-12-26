import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
  Screen,
  ScreenTitle,
  StatusBadge,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import {
  getProfessionalAccessPresentation,
  professionalAccessStates,
} from '../../src/features/professional/auth.js';
import { useProfessionalProfile } from '../../src/features/professional/ProfessionalContext.js';

export default function ProfessionalAccessPreviewScreen() {
  const theme = useProfessionalTheme();
  const { state } = useLocalSearchParams();
  const { sessionStatus, suspensionRef } = useProfessionalProfile();
  const resolvedState = typeof state === 'string' && state.trim()
    ? state
    : (sessionStatus === 'expired' || sessionStatus === 'revoked' ? sessionStatus : 'required');
  const presentation = getProfessionalAccessPresentation(resolvedState);

  return (
    <Screen>
      <ScreenTitle
        eyebrow="Access & session state"
        title={presentation.title}
        subtitle="Sign-in, session expiry, and access recovery outcomes."
      />
      <PreviewNotice>
        {sessionStatus === 'expired' || sessionStatus === 'revoked' || sessionStatus === 'suspended'
          ? `Current session state: ${sessionStatus.toUpperCase()}${suspensionRef ? ` (Ref: ${suspensionRef})` : ''}. Real access decisions remain enforced by the backend.`
          : 'Select an outcome below to preview access states. The server makes all real authentication and authorization decisions.'}
      </PreviewNotice>

      <Surface style={styles.card}>
        <View style={styles.statusRow}>
          <Text style={[styles.label, { color: theme.textMuted }]}>Session status</Text>
          <StatusBadge
            label={sessionStatus.toUpperCase()}
            tone={sessionStatus === 'authenticated'
              ? 'success'
              : sessionStatus === 'expired'
                ? 'warning'
                : sessionStatus === 'revoked' || sessionStatus === 'suspended'
                  ? 'danger'
                  : 'neutral'}
          />
        </View>
        <Text style={[styles.label, { color: theme.textMuted }]}>Preview a state</Text>
        <View style={styles.options}>
          {professionalAccessStates.map((item) => {
            const selected = item.id === presentation.id;
            return (
              <Link
                key={item.id}
                href={{ pathname: '/professional/access', params: { state: item.id } }}
                asChild
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={StyleSheet.flatten([
                    styles.option,
                    {
                      backgroundColor: selected ? theme.primary : theme.surface,
                      borderColor: selected ? theme.primary : theme.border,
                    },
                  ])}
                >
                  <Text style={[styles.optionText, { color: selected ? theme.onPrimary : theme.text }]}>
                    {item.label}
                  </Text>
                </Pressable>
              </Link>
            );
          })}
        </View>
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.message, { color: presentation.id === 'invalid' ? theme.danger : theme.text }]}
        >
          {presentation.message}
        </Text>
        <ActionButton href={presentation.actionHref}>{presentation.actionLabel}</ActionButton>
        {presentation.secondaryActionHref ? (
          <ActionButton href={presentation.secondaryActionHref} secondary>
            {presentation.secondaryActionLabel}
          </ActionButton>
        ) : null}
        <ActionButton href="/professional" secondary>Return to Today</ActionButton>
      </Surface>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
    marginTop: 14,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  options: {
    gap: 8,
  },
  option: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 11,
  },
  optionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
  },
});
