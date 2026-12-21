import { StyleSheet, View, type ViewStyle } from 'react-native';

import { radii, spacing } from '@/constants/theme';
import { Text } from './Text';

interface BadgeProps {
  label: string;
  color?: string;
  background?: string;
  dot?: boolean;
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

export const Badge = ({
  label,
  color = '#475569',
  background = '#f1f5f9',
  dot = false,
  size = 'sm',
  style,
}: BadgeProps) => (
  <View
    style={[
      styles.base,
      {
        backgroundColor: background,
        paddingHorizontal: size === 'sm' ? spacing.sm : spacing.md,
        paddingVertical: size === 'sm' ? 3 : 5,
      },
      style,
    ]}
  >
    {dot ? <View style={[styles.dot, { backgroundColor: color }]} /> : null}
    <Text
      variant="caption"
      color={color}
      weight="semibold"
      style={size === 'sm' ? styles.small : undefined}
      numberOfLines={1}
    >
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    maxWidth: '100%',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  small: { fontSize: 10.5, lineHeight: 13 },
});