import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useCustomerTheme } from '@/hooks/useCustomerTheme';

function SkeletonBlock({
  width = '100%',
  height = 16,
  borderRadius,
  style,
}) {
  const { colors, radii, reduceMotion } = useCustomerTheme();
  const [pulse] = useState(() => new Animated.Value(0.65));

  useEffect(() => {
    if (reduceMotion) {
      pulse.setValue(0.8);
      return undefined;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.5,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduceMotion]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[
        {
          width,
          height,
          borderRadius: borderRadius ?? radii.control,
          backgroundColor: colors.soft,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}

/**
 * SkeletonCard — matches 03-library/157-skeleton.png
 */
export function SkeletonCard({ style }) {
  const { colors, radii, spacing } = useCustomerTheme();

  return (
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
        style,
      ]}
    >
      <SkeletonBlock width={44} height={44} borderRadius={22} />
      <View style={styles.lines}>
        <SkeletonBlock width="58%" height={14} borderRadius={7} />
        <SkeletonBlock width="88%" height={11} borderRadius={6} />
      </View>
    </View>
  );
}

export default SkeletonBlock;

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  lines: {
    flex: 1,
    gap: 10,
  },
});
