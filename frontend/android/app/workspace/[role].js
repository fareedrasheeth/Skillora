import { useColorScheme, View, Text, StyleSheet, Pressable } from 'react-native';
import { Link, Redirect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getTheme } from '@skillora/shared';

const workspaces = {
  customer: {
    name: 'Customer',
    description: 'Service discovery, booking, and after-service tools will live here.',
    theme: 'customer',
  },
  professional: {
    name: 'Professional',
    description: 'Professional profile, work, availability, and career tools will live here.',
    theme: 'work',
  },
  company: {
    name: 'Company',
    description: 'Company hiring and workforce tools will live here.',
    theme: 'work',
  },
};

export default function WorkspacePreviewScreen() {
  const { role } = useLocalSearchParams();
  const workspace = typeof role === 'string' ? workspaces[role] : undefined;
  const systemColorScheme = useColorScheme();
  const theme = getTheme(
    workspace?.theme || 'work',
    systemColorScheme === 'dark' ? 'dark' : 'light',
  );

  if (role === 'professional') {
    return <Redirect href="/professional" />;
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.content}>
        <Text style={[styles.eyebrow, { color: theme.primary }]}>Development preview</Text>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          {workspace?.name || 'Workspace not found'}
        </Text>
        <Text style={[styles.description, { color: theme.textMuted }]}>
          {workspace?.description || 'Choose a workspace from the preview list.'}
        </Text>
        <View style={[styles.notice, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.noticeText, { color: theme.text }]}>
            Preview only. This screen does not authenticate you or grant access to data.
          </Text>
        </View>
        <Link href="/" asChild>
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.backButton,
              { backgroundColor: theme.primary },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.backText, { color: theme.onPrimary }]}>Back to workspaces</Text>
          </Pressable>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  eyebrow: {
    marginBottom: 12,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  description: {
    marginTop: 12,
    fontSize: 15,
    lineHeight: 23,
  },
  notice: {
    marginTop: 26,
    padding: 16,
    borderWidth: 1,
    borderRadius: 14,
  },
  noticeText: {
    fontSize: 13,
    lineHeight: 20,
  },
  backButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
