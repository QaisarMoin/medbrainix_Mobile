import { ArrowLeft } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  backLabel?: string;
  fallbackRoute?: string;
}

export const AppHeader = ({ title, subtitle, onBack, right, backLabel = 'Go back', fallbackRoute = '/(app)/home' }: AppHeaderProps) => {
  const router = useRouter();
  const { colors } = useAppTheme();
  const handleBack = onBack ?? (() => {
    if (router.canGoBack()) router.back();
    else router.replace(fallbackRoute as never);
  });

  return (
    <View style={[styles.root, { borderColor: colors.border }]}>
      <IconButton
        icon={<ArrowLeft size={20} color={colors.text} />}
        label={backLabel}
        variant="ghost"
        size={40}
        onPress={handleBack}
      />
      <View style={styles.titleWrap}>
        <Text variant="h3" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color={colors.textMuted} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : <View style={styles.spacer} />}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.lg,
  },
  titleWrap: { flex: 1, gap: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  spacer: { width: 40 },
});
