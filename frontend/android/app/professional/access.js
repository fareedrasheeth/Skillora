import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import {
  ActionButton,
  PreviewNotice,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';
import {
  getProfessionalAccessPresentation,
  professionalAccessStates,
} from '../../src/features/professional/auth.js';

export default function ProfessionalAccessPreviewScreen() {
  const theme = useProfessionalTheme();
  const { state } = useLocalSearchParams();
  const presentation = getProfessionalAccessPresentation(state);

  return (
    <Screen>
      <ScreenTitle
        eyebrow="Access state preview"
        title={presentation.title}
        subtitle="Example outcomes for sign-in and professional account access."
      />
      <PreviewNotice>
        Preview only. No credentials are checked and no account is authenticated or blocked here. The server must make all real authentication and authorization decisions.
      </PreviewNotice>

      <Surface style={styles.card}>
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
                  style={[
                    styles.option,
                    {
                      backgroundColor: selected ? theme.primary : theme.surface,
                      borderColor: selected ? theme.primary : theme.border,
                    },
                  ]}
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
        <ActionButton href="/professional" secondary>Return to Today preview</ActionButton>
      </Surface>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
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
