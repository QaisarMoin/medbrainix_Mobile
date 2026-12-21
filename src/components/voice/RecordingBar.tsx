import { Pencil, Square, X } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { formatDuration } from '@/features/voice/speech';
import { useAppTheme } from '@/hooks/useAppTheme';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { Waveform } from './Waveform';

interface RecordingBarProps {
  status: 'requesting' | 'listening' | 'stopping';
  durationMs: number;
  level?: number;
  onStop: () => void;
  onCancel: () => void;
  onEdit?: () => void;
}

const STATUS_LABEL = {
  requesting: 'Preparing microphone…',
  listening: 'Listening',
  stopping: 'Finishing transcription…',
} as const;

export const RecordingBar = ({
  status,
  durationMs,
  level = 0,
  onStop,
  onCancel,
  onEdit,
}: RecordingBarProps) => {
  const { colors, shadows } = useAppTheme();
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (status === 'listening') {
      pulse.value = withRepeat(withTiming(0.25, { duration: 700 }), -1, true);
    } else {
      pulse.value = withTiming(1, { duration: 180 });
    }
  }, [pulse, status]);

  const dotStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.border },
        shadows.card,
      ]}
    >
      <View style={styles.status}>
        <Animated.View style={[styles.dot, { backgroundColor: colors.danger }, dotStyle]} />
        <View style={styles.statusText}>
          <Text variant="label" weight="semibold">
            {STATUS_LABEL[status]}
          </Text>
          <Text variant="mono" color={colors.textMuted} style={styles.timer}>
            {formatDuration(durationMs)}
          </Text>
        </View>
      </View>

      <View style={styles.wave}>
        <Waveform active={status === 'listening'} level={level} bars={12} height={26} />
      </View>

      {onEdit ? (
        <IconButton
          icon={<Pencil size={16} color={colors.textSecondary} />}
          label="Open voice editor"
          variant="ghost"
          size={34}
          onPress={onEdit}
        />
      ) : null}

      <IconButton
        icon={<X size={17} color={colors.textSecondary} />}
        label="Cancel voice input"
        variant="ghost"
        size={34}
        onPress={onCancel}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Stop and keep recognised text"
        onPress={onStop}
        disabled={status === 'stopping'}
        style={({ pressed }) => [
          styles.stop,
          {
            backgroundColor: colors.danger,
            opacity: status === 'stopping' ? 0.5 : pressed ? 0.85 : 1,
          },
        ]}
      >
        <Square size={13} color="#ffffff" fill="#ffffff" strokeWidth={1.5} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 84,
  },
  statusText: {
    gap: 1,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  timer: {
    fontSize: 11,
    letterSpacing: 0.4,
  },
  wave: {
    flex: 1,
    minWidth: 24,
  },
  stop: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
});