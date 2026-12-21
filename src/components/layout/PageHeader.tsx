import { StyleSheet, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { Avatar } from '@/components/ui/Avatar';
import { Text } from '@/components/ui/Text';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  name?: string;
  avatarUri?: string | null;
  right?: React.ReactNode;
}

export const PageHeader = ({
  eyebrow,
  title,
  subtitle,
  name,
  avatarUri,
  right,
}: PageHeaderProps) => {
  const { colors } = useAppTheme();

  return (
    <View style={styles.root}>
      <View style={styles.text}>
        {eyebrow ? (
          <Text variant="eyebrow" color={colors.primaryText}>
            {eyebrow}
          </Text>
        ) : null}
        <Text variant="h1" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color={colors.textMuted} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ?? (name ? <Avatar name={name} uri={avatarUri} size={46} /> : null)}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  text: { flex: 1, gap: 2 },
});