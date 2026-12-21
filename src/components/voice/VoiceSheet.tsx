import * as Haptics from 'expo-haptics';
import { AlertCircle, Info, Keyboard, RefreshCw, Settings, Sparkles } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import {
  DEFAULT_VOICE_LANGUAGE,
  VOICE_DEVICE_UNAVAILABLE_MESSAGE,
  VOICE_LANGUAGES,
  VOICE_UNAVAILABLE_MESSAGE,
  formatDuration,
} from '@/features/voice/speech';
import { useVoiceInput } from '@/features/voice/useVoiceInput';
import { useAppTheme } from '@/hooks/useAppTheme';
import { MicButton } from './MicButton';
import { Waveform } from './Waveform';

interface VoiceSheetProps {
  visible: boolean;
  onClose: () => void;
  onApply: (text: string) => void;
  onCancel?: () => void;
  initialText?: string;
  language?: string;
  onLanguageChange?: (language: string) => void;
  title?: string;
  subtitle?: string;
  hint?: string;
  contextualStrings?: string[];
}

export const VoiceSheet = ({
  visible,
  onClose,
  onApply,
  onCancel,
  initialText = '',
  language = DEFAULT_VOICE_LANGUAGE,
  onLanguageChange,
  title = 'Voice input',
  subtitle = 'Speak naturally in Hindi or English',
  hint = 'You can edit the transcript before using it.',
  contextualStrings,
}: VoiceSheetProps) => {
  const { colors } = useAppTheme();
  const voice = useVoiceInput({
    language,
    contextualStrings,
    onFinalText: undefined,
  });
  const draft = voice.transcript;
  const wasVisible = useRef(false);
  const voiceRef = useRef(voice);
  useEffect(() => { voiceRef.current = voice; }, [voice]);

  useEffect(() => {
    if (visible && !wasVisible.current) {
      wasVisible.current = true;
      const seed = initialText.trim();
      const controller = voiceRef.current;
      controller.setText(seed);
      const timer = setTimeout(() => {
        if (!voiceRef.current.isAvailable) return;
        voiceRef.current.start();
      }, 320);
      return () => clearTimeout(timer);
    }

    if (!visible && wasVisible.current) {
      wasVisible.current = false;
      voiceRef.current.cancel();
    }
    return undefined;
  }, [visible, initialText]);

  useEffect(() => () => voiceRef.current.cancel(), []);

  const handleChange = (value: string) => {
    voice.setText(value);
  };

  const handleClose = () => {
    voice.cancel();
    onClose();
  };

  const handleCancel = () => {
    voice.cancel();
    onCancel?.();
    onClose();
  };

  const handleApply = () => {
    const value = voice.transcript.trim();
    if (!value) return;
    voice.cancel();
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onApply(value);
    onClose();
  };

  const retry = () => {
    voice.dismissError();
    voice.start();
  };

  const isBlockedPermission = voice.permission === 'blocked';
  const showUnavailable = !voice.isAvailable;
  const showPermissionBanner = isBlockedPermission && voice.error?.code !== 'module-missing';
  const showErrorBanner = Boolean(voice.error) && !showUnavailable;

  const statusLabel = showUnavailable
    ? 'Voice input unavailable'
    : voice.status === 'requesting'
      ? 'Preparing microphone…'
      : voice.status === 'listening'
        ? 'Listening — speak now'
        : voice.status === 'stopping'
          ? 'Finishing transcription…'
          : voice.status === 'error'
            ? 'Voice input paused'
            : draft.trim()
              ? 'Tap the microphone to continue'
              : 'Tap the microphone to start';

  const statusColor =
    voice.status === 'listening'
      ? colors.danger
      : voice.status === 'requesting' || voice.status === 'stopping'
        ? colors.warning
        : voice.status === 'error'
          ? colors.danger
          : colors.primaryText;

  return (
    <Sheet
      visible={visible}
      onClose={handleClose}
      title={title}
      subtitle={subtitle}
      scroll
      footer={
        <View style={styles.footer}>
          <Button
            label="Cancel"
            variant="secondary"
            fullWidth={false}
            style={styles.footerButton}
            onPress={handleCancel}
          />
          {voice.isActive ? (
            <Button
              label="Stop"
              variant="danger"
              fullWidth={false}
              style={styles.footerButton}
              onPress={voice.stop}
              icon={<View style={[styles.stopGlyph, { backgroundColor: '#ffffff' }]} />}
            />
          ) : (
            <Button
              label="Use text"
              fullWidth={false}
              style={styles.footerButton}
              onPress={handleApply}
              disabled={!draft.trim()}
              icon={<Sparkles size={16} color="#ffffff" />}
            />
          )}
        </View>
      }
    >
      <SegmentedControl
        options={VOICE_LANGUAGES.map((option) => ({ label: option.label, value: option.value }))}
        value={voice.language}
        onChange={(value) => { voice.setLanguage(value); onLanguageChange?.(value); }}
      />

      <View style={styles.hero}>
        <MicButton
          listening={voice.isListening}
          loading={voice.status === 'requesting'}
          disabled={showUnavailable || voice.status === 'stopping'}
          onPress={() => {
            if (voice.isListening) {
              voice.stop();
            } else {
              voice.start();
            }
          }}
          size={68}
        />

        <View style={styles.statusRow} accessibilityLiveRegion="polite">
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text variant="label" weight="semibold" color={statusColor}>
            {statusLabel}
          </Text>
          {voice.status === 'listening' || voice.status === 'stopping' ? (
            <Text variant="mono" color={colors.textMuted} style={styles.duration}>
              {formatDuration(voice.durationMs)}
            </Text>
          ) : null}
        </View>

        <Waveform
          active={voice.isListening}
          level={voice.volume}
          bars={31}
          height={42}
          color={voice.isListening ? colors.danger : colors.borderStrong}
        />
      </View>

      {showUnavailable ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: colors.warningSoft, borderColor: colors.warning + '44' },
          ]}
        >
          <AlertCircle size={18} color={colors.warning} />
          <View style={styles.bannerText}>
            <Text variant="label" weight="semibold" color={colors.warning}>
              Development build required
            </Text>
            <Text variant="caption" color={colors.textSecondary}>
              {voice.error?.code === 'module-missing'
                ? VOICE_UNAVAILABLE_MESSAGE
                : VOICE_DEVICE_UNAVAILABLE_MESSAGE}
            </Text>
            <Text variant="caption" color={colors.textMuted}>
              You can still type the transcript below.
            </Text>
          </View>
        </View>
      ) : null}

      {showPermissionBanner ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: colors.dangerSoft, borderColor: colors.danger + '33' },
          ]}
        >
          <AlertCircle size={18} color={colors.danger} />
          <View style={styles.bannerText}>
            <Text variant="label" weight="semibold" color={colors.danger}>
              Microphone access is blocked
            </Text>
            <Text variant="caption" color={colors.textSecondary}>
              Allow microphone and speech recognition for MedBrainix in your device settings.
            </Text>
            <View style={styles.bannerActions}>
              <Pressable
                accessibilityRole="button"
                onPress={voice.openSettings}
                style={[styles.action, { backgroundColor: colors.surface }]}
              >
                <Settings size={14} color={colors.danger} />
                <Text variant="caption" weight="semibold" color={colors.danger}>
                  Open settings
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}

      {showErrorBanner && !showPermissionBanner ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: colors.dangerSoft, borderColor: colors.danger + '33' },
          ]}
        >
          <AlertCircle size={18} color={colors.danger} />
          <View style={styles.bannerText}>
            <Text variant="label" weight="semibold" color={colors.danger}>
              Could not keep listening
            </Text>
            <Text variant="caption" color={colors.textSecondary}>
              {voice.error?.message}
            </Text>
            <View style={styles.bannerActions}>
              {voice.error?.canOpenSettings ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={voice.openSettings}
                  style={[styles.action, { backgroundColor: colors.surface }]}
                >
                  <Settings size={14} color={colors.danger} />
                  <Text variant="caption" weight="semibold" color={colors.danger}>
                    Settings
                  </Text>
                </Pressable>
              ) : null}
              {voice.error?.retryable ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={retry}
                  style={[styles.action, { backgroundColor: colors.surface }]}
                >
                  <RefreshCw size={14} color={colors.danger} />
                  <Text variant="caption" weight="semibold" color={colors.danger}>
                    Try again
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>
      ) : null}

      {voice.notice ? (
        <View
          style={[
            styles.banner,
            { backgroundColor: colors.infoSoft, borderColor: colors.info + '33' },
          ]}
        >
          <Info size={18} color={colors.info} />
          <View style={styles.bannerText}>
            <Text variant="caption" color={colors.textSecondary}>
              {voice.notice}
            </Text>
          </View>
        </View>
      ) : null}

      <Input
        label="Transcript"
        value={draft}
        onChangeText={handleChange}
        placeholder="Your words will appear here as you speak…"
        multiline
        textAlignVertical="top"
        style={styles.input}
        hint={hint}
        rightSlot={
          draft.trim() ? (
            <IconButton
              icon={<Keyboard size={16} color={colors.textMuted} />}
              label="Clear transcript"
              variant="ghost"
              size={30}
              onPress={() => {
                voice.clear();
              }}
            />
          ) : undefined
        }
      />
    </Sheet>
  );
};

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  duration: {
    fontSize: 11,
    letterSpacing: 0.5,
    marginLeft: 2,
  },
  banner: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'flex-start',
  },
  bannerText: {
    flex: 1,
    gap: 3,
  },
  bannerActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  input: {
    minHeight: 132,
    fontSize: 15,
    lineHeight: 22,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
  },
  footerButton: {
    flex: 1,
  },
  stopGlyph: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
});