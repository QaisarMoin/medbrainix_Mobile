import { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/useAppTheme';

interface WaveformProps {
  active: boolean;
  level?: number;
  bars?: number;
  height?: number;
  color?: string;
  style?: ViewStyle;
}

interface BarProps {
  index: number;
  active: boolean;
  level: number;
  height: number;
  color: string;
}

const Bar = ({ index, active, level, height, color }: BarProps) => {
  const amplitude = useSharedValue(0.12);
  const phase = useSharedValue(index * 0.08);

  useEffect(() => {
    amplitude.value = withTiming(active ? Math.max(0.18, level) : 0.08, { duration: 140 });
  }, [active, amplitude, level]);

  useEffect(() => {
    if (active) {
      phase.value = 0;
      phase.value = withRepeat(
        withTiming(1, { duration: 680 + (index % 6) * 80 }),
        -1,
        false,
      );
    } else {
      phase.value = withTiming(0, { duration: 200 });
    }
  }, [active, index, phase]);

  const animatedStyle = useAnimatedStyle(() => {
    const wave = 0.4 + 0.6 * Math.abs(Math.sin((phase.value + index * 0.11) * Math.PI * 2));
    const target = active ? 0.22 + amplitude.value * 0.78 * wave : 0.1;
    return {
      height: Math.max(3, Math.round(target * height)),
      opacity: active ? 0.95 : 0.45,
    };
  });

  return (
    <Animated.View
      style={[
        styles.bar,
        { backgroundColor: color, height: Math.max(3, height * 0.2) },
        animatedStyle,
      ]}
    />
  );
};

export const Waveform = ({
  active,
  level = 0,
  bars = 25,
  height = 44,
  color,
  style,
}: WaveformProps) => {
  const { colors } = useAppTheme();
  const barColor = color ?? colors.primary;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.container, { height }, style]}
    >
      {Array.from({ length: bars }).map((_, index) => (
        <Bar
          key={index}
          index={index}
          active={active}
          level={level}
          height={height}
          color={barColor}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  bar: {
    width: 3,
    borderRadius: 2,
  },
});