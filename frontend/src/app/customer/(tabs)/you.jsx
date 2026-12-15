import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Moon, RefreshCw, Sun, UserRound } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import CustomerScreenLayout from '@/layouts/CustomerScreenLayout';
import {
  CustomerButton,
  EmptyStateCard,
  StatusBadge,
} from '@/components/customer';
import { CUSTOMER_AUTH_ROUTES } from '@/navigation/customerRoutes';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { useApiConnection } from '@/hooks/useApiConnection';
import { useCustomerToast } from '@/context/CustomerToastContext';

export default function CustomerYouTab() {
  const router = useRouter();
  const { colors, typography, radii, spacing, isDark, toggleTheme } =
    useCustomerTheme();
  const { status, isChecking, baseUrl, retry } = useApiConnection();
  const { showToast } = useCustomerToast();

  const statusBadge =
    status === 'up'
      ? { label: 'Connected', tone: 'good' }
      : status === 'down'
        ? { label: 'Offline', tone: 'bad' }
        : { label: 'Not checked', tone: 'neutral' };

  async function handlePing() {
    const ok = await retry();
    showToast(
      ok ? 'Skillora API connected' : 'API offline — running mobile preview',
      { tone: ok ? 'success' : 'info' }
    );
  }

  return (
    <CustomerScreenLayout
      scrollable
      edges={['top', 'left', 'right']}
      refreshing={isChecking}
      onRefresh={handlePing}
    >
      <View
        style={{
          paddingTop: spacing.lg,
          paddingBottom: spacing.sectionSm,
          gap: spacing.lg,
        }}
      >
        <View style={{ gap: spacing.xs }}>
          <Text
            style={[
              typography.h1,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            You
          </Text>
          <Text
            style={[
              typography.copy,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Account, addresses, rewards, preferences, and support (19-you)
          </Text>
        </View>

        <EmptyStateCard
          icon={UserRound}
          title="Account hub ready"
          description="Module 1 profile, Module 8 rewards, and Module 9 Help Centre plug into this tab."
          actionLabel="Open Welcome / Auth Flow"
          onAction={() => router.push(CUSTOMER_AUTH_ROUTES.welcome)}
        />

        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.paper,
              borderColor: colors.line,
              borderRadius: radii.surface,
              padding: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Preferences & API
            </Text>
            <StatusBadge label={statusBadge.label} tone={statusBadge.tone} />
          </View>

          <Text
            style={[
              typography.meta,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            {baseUrl}
          </Text>

          <CustomerButton
            title={isDark ? 'Switch to Customer Light' : 'Switch to Customer Dark'}
            variant="tinted"
            leftIcon={isDark ? Sun : Moon}
            onPress={toggleTheme}
          />

          <CustomerButton
            title="Test API Connection"
            variant="secondary"
            loading={isChecking}
            leftIcon={RefreshCw}
            onPress={handlePing}
          />
        </View>
      </View>
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
