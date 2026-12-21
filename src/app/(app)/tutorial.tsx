import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';
import { CheckCircle2, ClipboardList, Mic, PlayCircle, Zap } from 'lucide-react-native';

import { authApi } from '@/api/endpoints/auth';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, Card, Screen, Text } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/authStore';

const VIDEO_URL = 'https://www.youtube.com/watch?v=ebL9i6AWGKA';

export default function TutorialScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const complete = useMutation({
    mutationFn: () => authApi.completeTutorial(),
    onSuccess: () => {
      if (user) setUser({ ...user, tutorial_completed: 1 });
      toast.success('Tutorial completed');
      router.replace('/home');
    },
    onError: () => toast.error('Could not save tutorial completion'),
  });

  const openVideo = async () => {
    try {
      await Linking.openURL(VIDEO_URL);
    } catch {
      toast.error('Could not open the tutorial video');
    }
  };

  return (
    <Screen scroll padded>
      <AppHeader title="Getting started" fallbackRoute="/(app)/manage" />
      <Card tone="primary" style={styles.hero}>
        <PlayCircle size={42} color={colors.primary} />
        <Text variant="h2">Welcome to MedBrainix</Text>
        <Text variant="body" color={colors.textMuted}>
          Take a quick tour of patient intake, the live queue, and voice assisted consultations.
        </Text>
        <Button label="Watch the video tutorial" icon={<PlayCircle size={18} color="#fff" />} onPress={() => void openVideo()} />
      </Card>

      <View style={styles.steps}>
        <Card style={styles.step}>
          <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}><ClipboardList size={20} color={colors.primary} /></View>
          <View style={styles.stepText}><Text variant="bodyStrong">Register patients</Text><Text variant="caption" color={colors.textMuted}>Capture demographics, appointment details, and vitals.</Text></View>
        </Card>
        <Card style={styles.step}>
          <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}><Mic size={20} color={colors.primary} /></View>
          <View style={styles.stepText}><Text variant="bodyStrong">Use voice during consultations</Text><Text variant="caption" color={colors.textMuted}>Dictate complaints and review AI suggestions before saving.</Text></View>
        </Card>
        <Card style={styles.step}>
          <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}><CheckCircle2 size={20} color={colors.primary} /></View>
          <View style={styles.stepText}><Text variant="bodyStrong">Track the visit</Text><Text variant="caption" color={colors.textMuted}>Update queue status and find reports and visit history on each patient record.</Text></View>
        </Card>
      </View>

      <Button label="Skip and finish setup" variant="secondary" loading={complete.isPending} onPress={() => complete.mutate()} />
      <Button label="View subscription plans" variant="ghost" icon={<Zap size={18} color={colors.primary} />} onPress={() => router.push('/subscription')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 14, marginBottom: 18 },
  steps: { gap: 12, marginBottom: 18 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 13 },
  stepText: { flex: 1, gap: 4 },
});
