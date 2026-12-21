import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, type ViewStyle } from 'react-native';

import { HIT_SLOP, radii } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

interface IconButtonProps {
  icon: React.ReactNode;
  onPress?: () => void;
  label: string;
  variant?: 'surface' | 'ghost' | 'primary' | 'danger';
  size?: number;
  disabled?: boolean;
  style?: ViewStyle;
}

export const IconButton = ({
  icon,
  onPress,
  label,
  variant = 'surface',
  size = 44,
  disabled = false,
  style,
}: IconButtonProps) => {
  const { colors } = useAppTheme();

  const background =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
        ? colors.dangerSoft
        : variant === 'ghost'
          ? 'transparent'
          : colors.surface;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={HIT_SLOP}
      disabled={disabled}
      onPress={() => {
        if (disabled) return;
        void Haptics.selectionAsync();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: background,
          borderColor: variant === 'surface' ? colors.border : 'transparent',
          opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});