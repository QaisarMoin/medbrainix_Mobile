import { StyleSheet, View, type ViewStyle } from 'react-native';

import { radii, spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Text } from './Text';

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  accent?: string;
  style?: ViewStyle;
}

export const StatCard = ({ label, value, hint, icon, accent, style }: StatCardProps) => {
  const { colors, shadows } = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        shadows.card,
        style,
      ]}
    >
      <View style={styles.top}>
        <Text variant="caption" color={colors.textMuted} numberOfLines={1}>
          {label}
        </Text>
        {icon ? (
          <View style={[styles.icon, { backgroundColor: (accent ?? colors.primary) + '18' }]}>
            {icon}
          </View>
        ) : null}
      </View>
      <Text variant="h1" style={styles.value} numberOfLines={1}>
        {value}
      </Text>
      {hint ? (
        <Text variant="caption" color={colors.textMuted} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 140,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: 4,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    marginTop: 2,
  },
});