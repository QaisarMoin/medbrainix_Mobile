import { CheckCircle2, Info, XCircle } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radii, spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Text } from '@/components/ui/Text';
import { useToastStore } from './toastStore';

export const ToastHost = () => {
  const insets = useSafeAreaInsets();
  const { colors, isDark, shadows } = useAppTheme();
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  if (toasts.length === 0) return null;

  return (
    <View pointerEvents="box-none" style={[styles.root, { top: insets.top + 6 }]}>
      {toasts.map((item) => {
        const tone =
          item.kind === 'success'
            ? { color: colors.success, bg: colors.successSoft }
            : item.kind === 'error'
              ? { color: colors.danger, bg: colors.dangerSoft }
              : { color: colors.info, bg: colors.infoSoft };
        const Icon = item.kind === 'success' ? CheckCircle2 : item.kind === 'error' ? XCircle : Info;

        return (
          <Animated.View
            key={item.id}
            entering={FadeInUp.duration(200)}
            exiting={FadeOutUp.duration(160)}
            style={[
              styles.toast,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
              shadows.floating,
            ]}
          >
            <Pressable
              accessibilityRole="alert"
              accessibilityLabel={item.message}
              onPress={() => dismiss(item.id)}
              style={styles.press}
            >
              <View style={[styles.icon, { backgroundColor: tone.bg }]}>
                <Icon size={17} color={tone.color} />
              </View>
              <Text variant="caption" style={styles.message} numberOfLines={4}>
                {item.message}
              </Text>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    gap: spacing.sm,
    zIndex: 1000,
  },
  toast: {
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  press: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    flex: 1,
    lineHeight: 18,
  },
});