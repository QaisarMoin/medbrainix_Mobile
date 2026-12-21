import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { radii, spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Button } from './Button';
import { Text } from './Text';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog = ({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) => {
  const { colors, shadows } = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          onPress={onCancel}
          accessibilityLabel="Dismiss"
        />
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
            shadows.floating,
          ]}
        >
          <View
            style={[
              styles.icon,
              { backgroundColor: destructive ? colors.dangerSoft : colors.warningSoft },
            ]}
          >
            <AlertTriangle
              size={22}
              color={destructive ? colors.danger : colors.warning}
            />
          </View>
          <Text variant="h3" align="center">
            {title}
          </Text>
          <Text variant="caption" color={colors.textMuted} align="center" style={styles.message}>
            {message}
          </Text>
          <View style={styles.actions}>
            <Button
              label={cancelLabel}
              variant="secondary"
              onPress={onCancel}
              disabled={loading}
              style={styles.action}
            />
            <Button
              label={confirmLabel}
              variant={destructive ? 'danger' : 'primary'}
              onPress={onConfirm}
              loading={loading}
              style={styles.action}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

interface InfoDialogProps {
  visible: boolean;
  title: string;
  message: string;
  tone?: 'success' | 'error' | 'info';
  buttonLabel?: string;
  onClose: () => void;
}

export const InfoDialog = ({
  visible,
  title,
  message,
  tone = 'info',
  buttonLabel = 'Done',
  onClose,
}: InfoDialogProps) => {
  const { colors, shadows } = useAppTheme();
  const toneColor =
    tone === 'success' ? colors.success : tone === 'error' ? colors.danger : colors.info;
  const toneBg =
    tone === 'success' ? colors.successSoft : tone === 'error' ? colors.dangerSoft : colors.infoSoft;
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'error' ? XCircle : Info;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          onPress={onClose}
        />
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
            shadows.floating,
          ]}
        >
          <View style={[styles.icon, { backgroundColor: toneBg }]}>
            <Icon size={22} color={toneColor} />
          </View>
          <Text variant="h3" align="center">
            {title}
          </Text>
          <Text variant="caption" color={colors.textMuted} align="center" style={styles.message}>
            {message}
          </Text>
          <Button label={buttonLabel} onPress={onClose} style={styles.fullButton} />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  message: {
    marginTop: 2,
    marginBottom: spacing.lg,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
  },
  action: { flex: 1 },
  fullButton: { width: '100%' },
});