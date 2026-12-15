import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Star } from 'lucide-react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function StarRatingSelector({
  value = 0,
  maxStars = 5,
  onChange,
  readOnly = false,
  size = 28,
  style,
}) {
  const { colors, spacing, accessibility } = useCustomerTheme();
  const stars = Array.from({ length: maxStars }, (_, idx) => idx + 1);

  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={`Rating ${value} out of ${maxStars} stars`}
      style={[styles.row, { gap: spacing.xs }, style]}
    >
      {stars.map((starValue) => {
        const filled = starValue <= value;
        return (
          <Pressable
            key={starValue}
            accessibilityRole="button"
            accessibilityLabel={`${starValue} ${starValue === 1 ? 'star' : 'stars'}`}
            accessibilityState={{ selected: filled, disabled: readOnly }}
            disabled={readOnly}
            onPress={() => onChange?.(starValue)}
            style={({ pressed }) => [
              styles.starButton,
              {
                minWidth: readOnly ? size : accessibility.minTouchTarget,
                minHeight: readOnly ? size : accessibility.minTouchTarget,
                opacity: pressed && !readOnly ? 0.78 : 1,
              },
            ]}
          >
            <Star
              size={size}
              color={filled ? colors.gold : colors.edge}
              fill={filled ? colors.gold : 'transparent'}
              strokeWidth={1.85}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

export default StarRatingSelector;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
