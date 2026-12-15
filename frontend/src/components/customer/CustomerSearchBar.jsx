import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Search, SlidersHorizontal, X } from 'lucide-react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';
import { getTouchHitSlop } from '@/constants/customerTheme';

function CustomerSearchBar({
  value,
  onChangeText,
  placeholder = 'Search for a service or a professional',
  onSubmitEditing,
  onClear,
  onFilterPress,
  style,
}) {
  const { colors, typography, radii, spacing, accessibility } = useCustomerTheme();

  const handleClear = () => {
    if (onClear) {
      onClear();
    } else if (onChangeText) {
      onChangeText('');
    }
  };

  return (
    <View style={[styles.row, { gap: spacing.sm }, style]}>
      <View
        style={[
          styles.searchBox,
          {
            minHeight: Math.max(52, accessibility.minTouchTarget),
            backgroundColor: colors.soft,
            borderRadius: radii.surface,
            paddingHorizontal: spacing.lg,
            gap: spacing.md,
          },
        ]}
      >
        <Search size={20} color={colors.sub} strokeWidth={1.85} />
        <TextInput
          accessibilityLabel={placeholder}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.sub}
          returnKeyType="search"
          onSubmitEditing={onSubmitEditing}
          style={[
            typography.body,
            styles.input,
            { color: colors.ink, includeFontPadding: false },
          ]}
        />
        {value ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            hitSlop={getTouchHitSlop(28)}
            onPress={handleClear}
            style={styles.clearButton}
          >
            <X size={18} color={colors.sub} strokeWidth={1.85} />
          </Pressable>
        ) : null}
      </View>

      {onFilterPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open search filters"
          onPress={onFilterPress}
          style={({ pressed }) => [
            styles.filterButton,
            {
              width: Math.max(52, accessibility.minTouchTarget),
              height: Math.max(52, accessibility.minTouchTarget),
              borderRadius: radii.pill,
              backgroundColor: colors.soft,
              opacity: pressed ? 0.82 : 1,
            },
          ]}
        >
          <SlidersHorizontal size={20} color={colors.ink} strokeWidth={1.85} />
        </Pressable>
      ) : null}
    </View>
  );
}

export default CustomerSearchBar;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    paddingVertical: 0,
  },
  clearButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
