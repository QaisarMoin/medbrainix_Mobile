import * as Haptics from 'expo-haptics';
import { Mic, Square } from 'lucide-react-native';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/useAppTheme';

interface MicButtonProps {
  listening: boolean;
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
  size?: number;
  style?: ViewStyle;
  accessibilityLabel?: string;
}

export const MicButton = ({
  listening,
  loading = false,
  disabled = false,
  onPress,
  size = 64,
  style,
  accessibilityLabel,
}: MicButtonProps) => {
  const { colors } = useAppTheme();
  const pulseOne = useSharedValue(0);
  const pulseTwo = useSharedValue(0);

  useEffect(() => {
    if (listening) {
      pulseOne.value = 0;
      pulseOne.value = withRepeat(
        withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }),
        -1,
        false,
      );
      pulseTwo.value = 0;
      pulseTwo.value = withRepeat(
        withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }),
        -1,
        false,
      );
    } else {
      pulseOne.value = withTiming(0, { duration: 180 });
      pulseTwo.value = withTiming(0, { duration: 180 });
    }
  }, [listening, pulseOne, pulseTwo]);

  const ringOneStyle = useAnimatedStyle(() => ({
    opacity: listening ? 0.38 * (1 - pulseOne.value) : 0,
    transform: [{ scale: 1 + pulseOne.value * 0.65 }],
  }));

  const ringTwoStyle = useAnimatedStyle(() => ({
    opacity: listening ? 0.24 * (1 - pulseTwo.value) : 0,
    transform: [{ scale: 1 + pulseTwo.value * 0.95 }],
  }));

  const background = listening ? colors.danger : colors.primary;
  const iconColor = listening ? '#ffffff' : colors.textInverse;

  return (
    <View style={[styles.wrapper, { width: size * 1.9, height: size * 1.9 }, style]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.dangerSoft,
          },
          ringTwoStyle,
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.dangerSoft,
          },
          ringOneStyle,
        ]}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? (listening ? 'Stop voice input' : 'Start voice input')}
        accessibilityHint={
          listening ? 'Stops listening and keeps the recognised text' : 'Starts listening for speech'
        }
        accessibilityState={{ disabled, busy: loading, selected: listening }}
        disabled={disabled || loading}
        onPress={() => {
          if (disabled || loading) return;
          void Haptics.impactAsync(
            listening ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium,
          );
          onPress();
        }}
        style={({ pressed }) => [
          styles.button,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: background,
            opacity: disabled ? 0.4 : pressed ? 0.88 : 1,
            borderColor: listening ? colors.danger : colors.primary,
          },
          !listening && {
            shadowColor: colors.primary,
            shadowOpacity: 0.3,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 6 },
            elevation: 6,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator color={iconColor} />
        ) : listening ? (
          <Square size={size * 0.32} color={iconColor} fill={iconColor} strokeWidth={1.5} />
        ) : (
          <Mic size={size * 0.4} color={iconColor} strokeWidth={2} />
        )}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});