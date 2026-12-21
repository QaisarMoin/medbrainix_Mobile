import { useRouter } from 'expo-router';
import { Building2, Users, Pill, CreditCard, Stethoscope, MessageCircle, MessageSquareText, History, CircleHelp, SlidersHorizontal } from 'lucide-react-native';
import { StyleSheet, View, Pressable } from 'react-native';

import { AppHeader } from '@/components/layout/AppHeader';
import { Card, Screen, Text } from '@/components/ui';
import { useAppTheme } from '@/hooks/useAppTheme';

const links = [
  { title: 'Clinic profile', detail: 'Contact details and clinic identity', route: '/clinic', icon: Building2 },
  { title: 'Doctors and staff', detail: 'Manage doctors and receptionists', route: '/staff', icon: Users },
  { title: 'Register a past visit', detail: 'Add a historical patient record outside today’s queue', route: '/patients/archive', icon: History },
  { title: 'Doctor profile', detail: 'Professional details and signature', route: '/doctor-profile', icon: Stethoscope },
  { title: 'Medicine and test catalog', detail: 'Manage clinic-specific options', route: '/catalog', icon: Pill },
  { title: 'Clinic settings', detail: 'Choose specialties and manage reusable care protocols', route: '/clinic-settings', icon: SlidersHorizontal },
  { title: 'Subscription and invoices', detail: 'Plan, renewal, and billing history', route: '/subscription', icon: CreditCard },
  { title: 'Getting started', detail: 'Watch the tutorial and review the main workflows', route: '/tutorial', icon: CircleHelp },
  { title: 'WhatsApp', detail: 'Connection status and clinic messaging', route: '/whatsapp', icon: MessageCircle },
  { title: 'Feedback', detail: 'Share an issue or product suggestion', route: '/feedback', icon: MessageSquareText },
] as const;

export default function ManageScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  return (
    <Screen scroll padded>
      <AppHeader title="Clinic tools" onBack={() => router.replace('/(app)/home' as never)} />
      <Text variant="body" color={colors.textMuted} style={styles.intro}>Manage the clinic settings available to your account.</Text>
      <View style={styles.list}>
        {links.map(({ title, detail, route, icon: Icon }) => (
          <Pressable key={route} onPress={() => router.push(route as never)}><Card style={styles.card}>
            <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}><Icon size={20} color={colors.primary} /></View>
            <View style={styles.body}><Text variant="bodyStrong">{title}</Text><Text variant="caption" color={colors.textMuted}>{detail}</Text></View>
          </Card></Pressable>
        ))}
      </View>
    </Screen>
  );
}
const styles = StyleSheet.create({ intro: { marginBottom: 18 }, list: { gap: 12 }, card: { flexDirection: 'row', alignItems: 'center', gap: 14 }, icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, body: { flex: 1, gap: 4 } });
