import { useMemo } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import Constants from 'expo-constants';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  createApiClient,
  getTheme,
  resolveApiBaseUrl,
  useApiConnection,
} from '@skillora/shared';

const roles = [
  {
    id: 'customer',
    name: 'Customer',
    description: 'Discover trusted professionals and manage your services.',
    initials: 'CU',
  },
  {
    id: 'professional',
    name: 'Professional',
    description: 'Manage your work, skills, availability, and career.',
    initials: 'PR',
  },
  {
    id: 'company',
    name: 'Company',
    description: 'Coordinate your people, vacancies, and workforce.',
    initials: 'CO',
  },
];

const apiClient = createApiClient({
  baseUrl: resolveApiBaseUrl({
    envBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    isPhysicalDevice: Boolean(Constants.isDevice),
    expoHostUri: Constants.expoConfig?.hostUri
      || Constants.manifest2?.extra?.expoGo?.debuggerHost
      || null,
  }),
});

function ApiConnection({ connection, theme }) {
  const statusLabel = {
    checking: 'Checking API connection',
    connected: 'API connected',
    disconnected: 'API unavailable',
  }[connection.status];

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.connectionCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
    >
      <View
        style={[
          styles.statusDot,
          {
            backgroundColor: connection.status === 'connected'
              ? theme.success
              : connection.status === 'disconnected'
                ? theme.danger
                : theme.warning,
          },
        ]}
      />
      <View style={styles.connectionCopy}>
        <Text style={[styles.connectionTitle, { color: theme.text }]}>{statusLabel}</Text>
        <Text style={[styles.connectionDetail, { color: theme.textMuted }]}>
          {connection.status === 'connected'
            ? 'The health endpoint responded successfully.'
            : connection.status === 'checking'
              ? 'Checking the configured /api/v1/health endpoint.'
              : connection.error}
        </Text>
      </View>
      {connection.status === 'disconnected' && (
        <Pressable
          accessibilityRole="button"
          onPress={connection.retry}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <Text style={[styles.retryText, { color: theme.primary }]}>Retry</Text>
        </Pressable>
      )}
    </View>
  );
}

export default function RolePreviewScreen() {
  const systemColorScheme = useColorScheme();
  const theme = getTheme('work', systemColorScheme === 'dark' ? 'dark' : 'light');
  const connection = useApiConnection(apiClient);
  const pageStyle = useMemo(() => ({
    backgroundColor: theme.background,
  }), [theme.background]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safeArea, pageStyle]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={[styles.brandMark, { backgroundColor: theme.primary }]}>
            <Text style={[styles.brandMarkText, { color: theme.onPrimary }]}>S</Text>
          </View>
          <Text style={[styles.brandName, { color: theme.text }]}>skillora</Text>
          <Text style={[styles.environment, { color: theme.textMuted }]}>PREVIEW</Text>
        </View>

        <View style={styles.intro}>
          <Text style={[styles.eyebrow, { color: theme.primary }]}>One platform, every role</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
            Choose a workspace
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Explore a development preview. Sign-in and business workflows are not enabled yet.
          </Text>
        </View>

        <View style={styles.roleList}>
          {roles.map((role) => (
            <Link
              href={{ pathname: '/workspace/[role]', params: { role: role.id } }}
              asChild
              key={role.id}
            >
              <Pressable
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.roleCard,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.roleAvatar, { backgroundColor: theme.surfaceMuted }]}>
                  <Text style={[styles.roleAvatarText, { color: theme.primary }]}>{role.initials}</Text>
                </View>
                <View style={styles.roleCopy}>
                  <Text style={[styles.roleName, { color: theme.text }]}>{role.name}</Text>
                  <Text style={[styles.roleDescription, { color: theme.textMuted }]}>
                    {role.description}
                  </Text>
                </View>
                <Text style={[styles.chevron, { color: theme.textMuted }]} accessibilityElementsHidden>
                  ›
                </Text>
              </Pressable>
            </Link>
          ))}
        </View>

        <View style={[styles.notice, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={[styles.noticeText, { color: theme.textMuted }]}>
            Preview only. Choosing a role does not sign you in or grant permissions.
          </Text>
        </View>

        <ApiConnection connection={connection} theme={theme} />

        <Text style={[styles.footer, { color: theme.textMuted }]}>
          Client previews are not an authorization boundary.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 620,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  header: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkText: {
    fontSize: 17,
    fontWeight: '800',
  },
  brandName: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  environment: {
    marginLeft: 'auto',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  intro: {
    paddingTop: 46,
    paddingBottom: 26,
  },
  eyebrow: {
    marginBottom: 11,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '800',
    letterSpacing: -1,
  },
  subtitle: {
    marginTop: 12,
    fontSize: 15,
    lineHeight: 22,
  },
  roleList: {
    gap: 12,
  },
  roleCard: {
    minHeight: 94,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 15,
    borderWidth: 1,
    borderRadius: 16,
  },
  roleAvatar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  roleAvatarText: {
    fontSize: 13,
    fontWeight: '800',
  },
  roleCopy: {
    flex: 1,
    gap: 5,
  },
  roleName: {
    fontSize: 15,
    fontWeight: '700',
  },
  roleDescription: {
    fontSize: 12,
    lineHeight: 18,
  },
  chevron: {
    fontSize: 24,
  },
  notice: {
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
  },
  noticeText: {
    fontSize: 12,
    lineHeight: 18,
  },
  connectionCard: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 16,
    padding: 13,
    borderWidth: 1,
    borderRadius: 14,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  connectionCopy: {
    flex: 1,
    gap: 4,
  },
  connectionTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  connectionDetail: {
    fontSize: 11,
    lineHeight: 16,
  },
  retryButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  retryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  footer: {
    marginTop: 22,
    textAlign: 'center',
    fontSize: 11,
  },
  pressed: {
    opacity: 0.78,
  },
});
