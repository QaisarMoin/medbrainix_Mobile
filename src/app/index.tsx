import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/authStore';

export default function EntryScreen() {
  const status = useAuthStore((state) => state.status);
  const router = useRouter();
  const { colors } = useAppTheme();

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/home');
    } else if (status === 'unauthenticated') {
      router.replace('/login');
    }
  }, [router, status]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.mark, { backgroundColor: colors.primary }]}>
        <Text variant="h2" color={colors.textInverse} weight="extraBold">
          M
        </Text>
      </View>
      <Text variant="h2">MedBrainix</Text>
      <Text variant="caption" color={colors.textMuted}>
        Your clinic, in your pocket
      </Text>
      <ActivityIndicator color={colors.primary} style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  mark: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  spinner: {
    marginTop: 24,
  },
});