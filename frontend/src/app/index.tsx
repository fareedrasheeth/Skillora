import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Moon, Sparkles, Sun } from "lucide-react-native";
import CustomerScreenLayout from "@/layouts/CustomerScreenLayout";
import { useCustomerTheme } from "@/hooks/useCustomerTheme";
import { getTouchHitSlop } from "@/constants/customerTheme";

export default function HomeScreen() {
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

  const ThemeIcon = isDark ? Sun : Moon;

  return (
    <CustomerScreenLayout>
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

      <View style={[styles.main, { gap: spacing.sectionSm }]}>
        <View style={{ gap: spacing.sm }}>
          <Text
            style={[
              typography.h1,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            Skillora
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.sub, includeFontPadding: false },
            ]}
          >
            Customer Android workspace initialized with Skillora 03 Experience
            tokens, 390 × 844 baseline, and 20 dp side margins.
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
          <Text
            style={[
              typography.title,
              { color: colors.ink, includeFontPadding: false },
            ]}
          >
            Active Palette
          </Text>

          <View style={[styles.swatchRow, { gap: spacing.sm }]}>
            <View
              style={[
                styles.swatch,
                { backgroundColor: colors.accent, borderRadius: radii.control },
              ]}
            >
              <Text style={[typography.meta, { color: colors.on }]}>
                Violet
              </Text>
            </View>
            <View
              style={[
                styles.swatch,
                { backgroundColor: colors.pop, borderRadius: radii.control },
              ]}
            >
              <Text style={[typography.meta, { color: "#1C1933" }]}>
                Coral
              </Text>
            </View>
            <View
              style={[
                styles.swatch,
                {
                  backgroundColor: colors.soft,
                  borderRadius: radii.control,
                  borderWidth: 1,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text style={[typography.meta, { color: colors.ink }]}>
                Surface
              </Text>
            </View>
          </View>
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
  swatchRow: {
    flexDirection: "row",
  },
  swatch: {
    flex: 1,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
});
