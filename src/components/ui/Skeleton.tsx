import React, { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { radii, spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  radius?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export const Skeleton = ({ width = '100%', height = 16, radius, borderRadius, style }: SkeletonProps) => {
  const cornerRadius = radius ?? borderRadius ?? radii.sm;
  const { colors, isDark } = useAppTheme();
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 850 }), -1, true);
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: cornerRadius,
          backgroundColor: isDark ? colors.surfaceAlt : colors.border,
        },
        animatedStyle,
        style,
      ]}
    />
  );
};

export const SkeletonCard = () => {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Skeleton width={44} height={44} radius={22} />
      <View style={styles.lines}>
        <Skeleton width="62%" height={14} />
        <Skeleton width="40%" height={11} />
        <Skeleton width="80%" height={11} />
      </View>
    </View>
  );
};

export const SkeletonList = ({ count = 4 }: { count?: number }) => (
  <View style={styles.list}>
    {Array.from({ length: count }).map((_, index) => (
      <SkeletonCard key={index} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  lines: {
    flex: 1,
    gap: 7,
  },
  list: {
    gap: spacing.md,
  },
});