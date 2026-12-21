import * as Haptics from 'expo-haptics';
import { Mic } from 'lucide-react-native';
import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { Input } from '@/components/ui/Input';
import { useAppTheme } from '@/hooks/useAppTheme';
import { VoiceSheet } from './VoiceSheet';

interface VoiceFieldProps extends Omit<TextInputProps, 'value' | 'onChangeText'> {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  leftIcon?: React.ReactNode;
  value: string;
  onChangeText: (text: string) => void;
  containerStyle?: ViewStyle;
  voiceTitle?: string;
  voiceHint?: string;
  voiceLanguage?: string;
  onVoiceLanguageChange?: (language: string) => void;
  voiceMode?: 'append' | 'replace';
  contextualStrings?: string[];
}

/**
 * Text field with an inline microphone. Tapping the mic opens the full voice
 * sheet and starts listening, then writes the reviewed transcript back.
 */
export const VoiceField = ({
  label,
  error,
  hint,
  required,
  leftIcon,
  value,
  onChangeText,
  containerStyle,
  voiceTitle,
  voiceHint,
  voiceLanguage,
  onVoiceLanguageChange,
  voiceMode,
  contextualStrings,
  multiline,
  ...rest
}: VoiceFieldProps) => {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  const mode = voiceMode ?? (multiline ? 'append' : 'replace');

  return (
    <View style={containerStyle}>
      <Input
        {...rest}
        label={label}
        error={error}
        hint={hint}
        required={required}
        leftIcon={leftIcon}
        multiline={multiline}
        value={value}
        onChangeText={onChangeText}
        rightSlot={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label ? `Dictate ${label}` : 'Dictate'}
            accessibilityHint="Opens voice input and starts listening"
            hitSlop={8}
            onPress={() => {
              if (error) return;
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setOpen(true);
            }}
            style={({ pressed }) => [
              styles.mic,
              {
                backgroundColor: open ? colors.danger : colors.primarySoft,
                borderColor: open ? colors.danger : colors.primary + '33',
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Mic size={15} color={open ? '#ffffff' : colors.primaryText} strokeWidth={2} />
          </Pressable>
        }
      />

      <VoiceSheet
        visible={open}
        onClose={() => setOpen(false)}
        onCancel={() => setOpen(false)}
        onApply={(text) => {
          if (mode === 'replace') {
            onChangeText(text);
            return;
          }
          const base = value.trim();
          onChangeText(base ? `${base} ${text}` : text);
        }}
        initialText={mode === 'append' ? value : ''}
        title={voiceTitle ?? (label ? `Dictate ${label}` : 'Voice input')}
        language={voiceLanguage}
        onLanguageChange={onVoiceLanguageChange}
        hint={voiceHint}
        contextualStrings={contextualStrings}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  mic: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});