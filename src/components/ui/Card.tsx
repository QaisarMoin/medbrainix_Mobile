import React from 'react';
import { StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';

import { radii, spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

interface CardProps extends ViewProps {
  children: React.ReactNode;
  padded?: boolean;
  elevation?: boolean;
  style?: ViewStyle;
  tone?: 'surface' | 'muted' | 'primary';
}

export const Card = ({
  children,
  padded = true,
  elevation = true,
  style,
  tone = 'surface',
  ...rest
}: CardProps) => {
  const { colors, shadows, isDark } = useAppTheme();
  const background =
    tone === 'primary' ? colors.primarySoft : tone === 'muted' ? colors.surfaceMuted : colors.surface;

  return (
    <View
      {...rest}
      style={[
        styles.base,
        {
          backgroundColor: background,
          borderColor: tone === 'primary' ? colors.primary + '33' : colors.border,
        },
        padded && styles.padded,
        elevation && shadows.card,
        isDark && elevation ? styles.darkBorder : null,
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  padded: {
    padding: spacing.lg,
  },
  darkBorder: {
    borderWidth: 1,
  },
});