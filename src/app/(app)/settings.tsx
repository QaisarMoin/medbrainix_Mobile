import { useRouter } from 'expo-router';
import { LogOut, Building2, Mail, Phone, Shield, CreditCard } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Avatar, Button, Card, Screen, Text } from '@/components/ui';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/authStore';
import { formatDate } from '@/utils/format';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const clinic = user?.clinic_info;

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <Screen scroll padded>
      <Text variant="h1" style={styles.title}>
        Profile
      </Text>

      <Card style={styles.profileCard}>
        <View style={styles.profileRow}>
          <Avatar name={user?.name} uri={user?.profile_picture} size={72} />
          <View style={styles.profileBody}>
            <Text variant="h2" numberOfLines={1}>
              {user?.name}
            </Text>
            <Text variant="body" color={colors.textMuted}>
              {user?.email}
            </Text>
            <View style={[styles.roleBadge, { backgroundColor: colors.primarySoft }]}>
              <Text variant="caption" color={colors.primaryText} weight="semibold" style={styles.roleText}>
                {user?.role?.toUpperCase()}
              </Text>
            </View>
          </View>
        </View>
      </Card>

      <Text variant="eyebrow" color={colors.primaryText} style={styles.section}>
        Clinic
      </Text>

      <Card style={styles.clinicCard}>
        <View style={styles.clinicHeader}>
          <Building2 size={20} color={colors.primary} />
          <Text variant="h3" numberOfLines={1} style={styles.clinicName}>
            {clinic?.name ?? 'Your clinic'}
          </Text>
        </View>

        {clinic?.phone ? (
          <InfoRow icon={<Phone size={16} color={colors.textMuted} />} value={clinic.phone} />
        ) : null}
        {clinic?.email ? (
          <InfoRow icon={<Mail size={16} color={colors.textMuted} />} value={clinic.email} />
        ) : null}
        {clinic?.address ? (
          <InfoRow icon={<Shield size={16} color={colors.textMuted} />} value={clinic.address} />
        ) : null}
        {clinic?.plan_type ? (
          <InfoRow
            icon={<CreditCard size={16} color={colors.textMuted} />}
            value={`${clinic.plan_type} plan · ${clinic.billing_cycle ?? 'monthly'}`}
          />
        ) : null}
        {clinic?.current_period_end ? (
          <InfoRow
            icon={<Shield size={16} color={colors.textMuted} />}
            value={`Current period ends ${formatDate(clinic.current_period_end)}`}
          />
        ) : null}
      </Card>

      <View style={styles.footer}>
        <Button label="Log out" variant="danger" icon={<LogOut size={18} color="#fff" />} onPress={handleLogout} />
      </View>
    </Screen>
  );
}

function InfoRow({ icon, value }: { icon: React.ReactNode; value: string }) {
  return (
    <View style={styles.infoRow}>
      {icon}
      <Text variant="body" numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 8,
    marginBottom: 16,
  },
  profileCard: {
    marginBottom: 8,
  },
  profileRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  profileBody: {
    flex: 1,
    gap: 4,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 4,
  },
  roleText: {
    fontSize: 10,
    lineHeight: 13,
  },
  section: {
    marginTop: 16,
    marginBottom: 8,
  },
  clinicCard: {
    gap: 12,
  },
  clinicHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clinicName: {
    flex: 1,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  footer: {
    marginTop: 32,
    paddingBottom: 24,
  },
});
