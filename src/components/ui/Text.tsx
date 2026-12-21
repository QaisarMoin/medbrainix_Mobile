import React from 'react';
import {
  Text as RNText,
  StyleSheet,
  type TextProps as RNTextProps,
  type TextStyle,
} from 'react-native';

import { fontFamily, fontSize } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

export type TextVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'bodyStrong'
  | 'label'
  | 'caption'
  | 'mono'
  | 'eyebrow';

const VARIANT_STYLES: Record<TextVariant, TextStyle> = {
  display: {
    fontFamily: fontFamily.extraBold,
    fontSize: fontSize.display,
    lineHeight: 36,
    letterSpacing: -0.8,
  },
  h1: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.xxl,
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  h2: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.xl,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  h3: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.lg,
    lineHeight: 23,
  },
  body: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.md,
    lineHeight: 21,
  },
  bodyStrong: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.md,
    lineHeight: 21,
  },
  label: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.sm,
    lineHeight: 16,
  },
  caption: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.sm,
    lineHeight: 17,
  },
  mono: {
    fontFamily: fontFamily.mono,
    fontSize: fontSize.sm,
    lineHeight: 18,
    letterSpacing: 0.2,
  },
  eyebrow: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.xs,
    lineHeight: 14,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
};

interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
  weight?: 'regular' | 'medium' | 'semibold' | 'bold' | 'extraBold';
}

export const Text = ({
  variant = 'body',
  color,
  align,
  weight,
  style,
  ...rest
}: TextProps) => {
  const { colors } = useAppTheme();
  const weightStyle = weight
    ? { fontFamily: fontFamily[weight] }
    : null;

  return (
    <RNText
      {...rest}
      style={[
        styles.base,
        VARIANT_STYLES[variant],
        { color: color ?? colors.text },
        align ? { textAlign: align } : null,
        weightStyle,
        style,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
});