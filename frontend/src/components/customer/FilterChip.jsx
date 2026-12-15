import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CircleCheck, CircleDashed } from 'lucide-react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function FilterChip({
  label,
  selected = false,
  onPress,
  showCheckIndicator = false,
  icon: Icon,
  style,
}) {
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          minHeight: accessibility.minTouchTarget,
          borderRadius: radii.control,
          backgroundColor: selected ? colors.tint : colors.soft,
          borderColor: selected ? colors.accent : colors.line,
          paddingHorizontal: spacing.lg,
          gap: spacing.sm,
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {showCheckIndicator ? (
        selected ? (
          <CircleCheck size={18} color={colors.accent} strokeWidth={2} />
        ) : (
          <CircleDashed size={18} color={colors.sub} strokeWidth={1.85} />
        )
      ) : Icon ? (
        <Icon
          size={17}
          color={selected ? colors.accent : colors.sub}
          strokeWidth={1.85}
        />
      ) : null}

      <Text
        style={[
          typography.ui,
          {
            color: selected ? colors.accent : colors.ink,
            includeFontPadding: false,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function SegmentedControl({ options = [], value, onChange, style }) {
  const { colors, typography, radii, spacing, elevation, accessibility } =
    useCustomerTheme();

  return (
    <View
      style={[
        styles.segmentedTrack,
        {
          backgroundColor: colors.soft,
          borderRadius: radii.surface,
          padding: spacing.xs,
          gap: spacing.xs,
        },
        style,
      ]}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange?.(option.value)}
            style={[
              styles.segment,
              {
                minHeight: Math.max(44, accessibility.minTouchTarget - 4),
                borderRadius: radii.control,
                backgroundColor: active ? colors.paper : 'transparent',
              },
              active && elevation.selection,
            ]}
          >
            <Text
              style={[
                typography.ui,
                {
                  color: active ? colors.accent : colors.sub,
                  includeFontPadding: false,
                },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default FilterChip;

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  segmentedTrack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
