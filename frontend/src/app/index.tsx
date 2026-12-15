import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowRight, Moon, RefreshCw, Sparkles, Sun } from "lucide-react-native";
import { useRouter } from "expo-router";
import CustomerScreenLayout from "@/layouts/CustomerScreenLayout";
import { CustomerButton, StatusBadge } from "@/components/customer";
import {
  CUSTOMER_AUTH_ROUTES,
  CUSTOMER_TAB_ROUTES,
} from "@/navigation/customerRoutes";
import { useCustomerTheme } from "@/hooks/useCustomerTheme";
import { useApiConnection } from "@/hooks/useApiConnection";
import { useCustomerToast } from "@/context/CustomerToastContext";
import { getTouchHitSlop } from "@/constants/customerTheme";

export default function HomeScreen() {
  const router = useRouter();
  const {
    colors,
    typography,
    spacing,
    radii,
    accessibility,
    isDark,
    mode,
    toggleTheme,
  } = useCustomerTheme();
  const { status, isChecking, baseUrl, retry } = useApiConnection();
  const { showToast } = useCustomerToast();

  const ThemeIcon = isDark ? Sun : Moon;

  const statusConfig =
    status === "up"
      ? { label: "API connected", tone: "good" }
      : status === "down"
        ? { label: "API offline", tone: "bad" }
        : status === "checking"
          ? { label: "Checking API...", tone: "warn" }
          : { label: "API not checked", tone: "neutral" };

  async function handleCheckApi() {
    const ok = await retry();
    showToast(
      ok ? "Connected to Skillora API" : "API unreachable — preview mode active",
      { tone: ok ? "success" : "info" }
    );
  }

  return (
    <CustomerScreenLayout scrollable>
      <View style={[styles.headerRow, { paddingTop: spacing.lg }]}>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: colors.tint,
              borderRadius: radii.pill,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs + 2,
              gap: spacing.xs + 2,
            },
          ]}
        >
          <Sparkles size={16} color={colors.accent} strokeWidth={2} />
          <Text
            style={[
              typography.meta,
              { color: colors.accent, includeFontPadding: false },
            ]}
          >
            Customer · {mode === "dark" ? "Dark" : "Light"}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Switch to Customer ${isDark ? "light" : "dark"} theme`}
          hitSlop={getTouchHitSlop(accessibility.minTouchTarget)}
          onPress={toggleTheme}
          style={({ pressed }) => [
            styles.themeToggle,
            {
              width: accessibility.minTouchTarget,
              height: accessibility.minTouchTarget,
              borderRadius: radii.control,
              backgroundColor: colors.soft,
              borderColor: colors.line,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <ThemeIcon size={20} color={colors.ink} strokeWidth={1.85} />
        </Pressable>
      </View>

      <View
        style={[
          styles.main,
          { gap: spacing.sectionSm, paddingVertical: spacing.sectionLg },
        ]}
      >
        <View style={{ gap: spacing.sm }}>
          <Text
            style={[
              typography.h1,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            Skillora Customer
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Core frontend infrastructure, 5-tab navigation shell, and reusable
            Customer UI components are ready.
          </Text>
        </View>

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
          <View style={styles.apiRow}>
            <Text
              style={[
                typography.title,
                { color: colors.ink, includeFontPadding: false },
              ]}
            >
              Backend Connection
            </Text>
            <StatusBadge label={statusConfig.label} tone={statusConfig.tone} />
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
            title="Check API health"
            variant="secondary"
            loading={isChecking}
            leftIcon={RefreshCw}
            onPress={handleCheckApi}
          />
        </View>

        <View style={{ gap: spacing.md }}>
          <CustomerButton
            title="Open Customer 5-Tab Shell"
            rightIcon={ArrowRight}
            onPress={() => router.push(CUSTOMER_TAB_ROUTES.home)}
          />
          <CustomerButton
            title="Open Auth Stack Shell"
            variant="tinted"
            onPress={() => router.push(CUSTOMER_AUTH_ROUTES.welcome)}
          />
        </View>
      </View>
    </CustomerScreenLayout>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
  },
  themeToggle: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  main: {
    flex: 1,
    justifyContent: "center",
  },
  card: {
    borderWidth: 1,
  },
  apiRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
});
