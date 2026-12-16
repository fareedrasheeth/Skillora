import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { ProfessionalProvider } from '../../src/features/professional/ProfessionalContext.js';
import {
  ActionButton,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';

export default function ProfessionalLayout() {
  return (
    <ProfessionalProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </ProfessionalProvider>
  );
}

export function SuspenseFallback() {
  const theme = useProfessionalTheme();

  return (
    <Screen>
      <View style={styles.loading}>
        <ActivityIndicator accessibilityLabel="Loading professional screen" color={theme.primary} size="large" />
        <Text accessibilityLiveRegion="polite" style={[styles.loadingText, { color: theme.textMuted }]}>
          Loading professional screen...
        </Text>
      </View>
    </Screen>
  );
}

export function ErrorBoundary({ retry }) {
  const theme = useProfessionalTheme();

  return (
    <Screen>
      <ScreenTitle title="We couldn't open this screen" subtitle="The preview ran into a problem." />
      <Surface style={styles.errorCard}>
        <Text accessibilityLiveRegion="polite" style={[styles.errorText, { color: theme.textMuted }]}>
          Try opening the screen again, or return to Today.
        </Text>
        <ActionButton onPress={retry}>Try again</ActionButton>
        <ActionButton href="/professional" secondary>Return to Today</ActionButton>
      </Surface>
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
  },
  errorCard: {
    gap: 12,
  },
  errorText: {
    fontSize: 13,
    lineHeight: 20,
  },
});
