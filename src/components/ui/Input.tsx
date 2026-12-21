import { Eye, EyeOff } from 'lucide-react-native';
import React, { forwardRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { fontFamily, fontSize, HIT_SLOP, radii, spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Text } from './Text';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  containerStyle?: ViewStyle;
}

export const Input = forwardRef<React.ComponentRef<typeof TextInput>, InputProps>(
  (
    {
      label,
      error,
      hint,
      required,
      leftIcon,
      rightSlot,
      secureTextEntry,
      containerStyle,
      multiline,
      style,
      onFocus,
      onBlur,
      editable = true,
      ...rest
    },
    ref,
  ) => {
    const { colors } = useAppTheme();
    const [focused, setFocused] = useState(false);
    const [revealed, setRevealed] = useState(false);

    const borderColor = error
      ? colors.danger
      : focused
        ? colors.primary
        : colors.border;

    return (
      <View style={[styles.container, containerStyle]}>
        {label ? (
          <View style={styles.labelRow}>
            <Text variant="label" color={colors.textSecondary}>
              {label}
              {required ? <Text color={colors.danger}> *</Text> : null}
            </Text>
          </View>
        ) : null}

        <View
          style={[
            styles.field,
            {
              borderColor,
              backgroundColor: colors.input,
              minHeight: multiline ? 108 : 50,
              alignItems: multiline ? 'flex-start' : 'center',
              opacity: editable ? 1 : 0.65,
            },
          ]}
        >
          {leftIcon ? <View style={styles.left}>{leftIcon}</View> : null}

          <TextInput
            ref={ref}
            {...rest}
            editable={editable}
            multiline={multiline}
            secureTextEntry={secureTextEntry && !revealed}
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.primary}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            style={[
              styles.input,
              {
                color: colors.text,
                paddingTop: multiline ? spacing.md : 0,
                textAlignVertical: multiline ? 'top' : 'center',
              },
              style,
            ]}
          />

          {secureTextEntry ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
              hitSlop={HIT_SLOP}
              onPress={() => setRevealed((value) => !value)}
              style={styles.trailing}
            >
              {revealed ? (
                <EyeOff size={19} color={colors.textMuted} />
              ) : (
                <Eye size={19} color={colors.textMuted} />
              )}
            </Pressable>
          ) : null}

          {rightSlot ? <View style={styles.trailing}>{rightSlot}</View> : null}
        </View>

        {error ? (
          <Text variant="caption" color={colors.danger} style={styles.message}>
            {error}
          </Text>
        ) : hint ? (
          <Text variant="caption" color={colors.textMuted} style={styles.message}>
            {hint}
          </Text>
        ) : null}
      </View>
    );
  },
);

Input.displayName = 'Input';

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  field: {
    flexDirection: 'row',
    borderWidth: 1.5,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
  },
  input: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.md,
    paddingVertical: 0,
  },
  left: {
    marginRight: spacing.sm,
    justifyContent: 'center',
    alignSelf: 'center',
  },
  trailing: {
    marginLeft: spacing.sm,
    justifyContent: 'center',
    alignSelf: 'center',
  },
  message: {
    marginTop: 5,
  },
});