import { StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  Screen,
  ScreenTitle,
  Surface,
  useProfessionalTheme,
} from '../../src/features/professional/components.js';

export default function ProfessionalNotFoundScreen() {
  const theme = useProfessionalTheme();

  return (
    <Screen>
      <ScreenTitle title="Page not found" subtitle="This professional screen is not available." />
      <Surface style={styles.card}>
        <Text style={[styles.message, { color: theme.textMuted }]}>
          The link may be incorrect or the preview item may no longer be available.
        </Text>
        <View style={styles.action}>
          <ActionButton href="/professional">Return to Today</ActionButton>
        </View>
      </Surface>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
  },
  message: {
    fontSize: 13,
    lineHeight: 20,
  },
  action: {
    marginTop: 9,
  },
});
