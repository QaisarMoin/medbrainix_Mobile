import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Phone, Mail, MapPin, Calendar, Stethoscope, FileText, ChevronRight } from 'lucide-react-native';
import { StyleSheet, View, Pressable } from 'react-native';

import { patientApi } from '@/api/endpoints/patients';
import { queryKeys } from '@/api/queryKeys';
import { AppHeader } from '@/components/layout/AppHeader';
import { VitalsGrid } from '@/components/patient/VitalsGrid';
import { Avatar, Badge, Button, Card, ErrorState, Screen, SectionHeader, Skeleton, Text } from '@/components/ui';
import { useAppTheme } from '@/hooks/useAppTheme';
import { formatDate, formatDateTime, genderLabel, maskPhone, relativeDay } from '@/utils/format';

export default function PatientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();

  const {
    data: patient,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.patient(id),
    queryFn: () => patientApi.getById(id).then((res) => res.data),
  });

  if (isLoading) {
    return (
      <Screen padded>
        <Skeleton height={140} borderRadius={16} />
        <Skeleton height={120} borderRadius={16} />
        <Skeleton height={200} borderRadius={16} />
      </Screen>
    );
  }

  if (error || !patient) {
    return (
      <Screen padded>
        <AppHeader title="Patient" onBack={() => router.back()} />
        <ErrorState message="Could not load patient details." onRetry={refetch} />
      </Screen>
    );
  }

  return (
    <Screen scroll padded onRefresh={refetch} refreshing={isLoading}>
      <AppHeader title="Patient details" onBack={() => router.back()} />

      <Card style={styles.profileCard}>
        <View style={styles.profileRow}>
          <Avatar name={patient.name} size={64} />
          <View style={styles.profileBody}>
            <Text variant="h2" numberOfLines={1}>
              {patient.name}
            </Text>
            <Text variant="body" color={colors.textMuted}>
              {patient.age ? `${patient.age} yrs` : 'Age not set'} · {genderLabel(patient.gender)}
            </Text>
            <View style={styles.profileBadges}>
              <Badge label={(patient.status || 'active').toUpperCase()} />
              {patient.visit_type ? <Badge label={patient.visit_type === 'revisit' ? 'Revisit' : 'New'} /> : null}
            </View>
          </View>
        </View>

        <View style={styles.contactGrid}>
          <ContactItem icon={<Phone size={16} color={colors.primary} />} value={maskPhone(patient.phone)} />
          {patient.email ? <ContactItem icon={<Mail size={16} color={colors.primary} />} value={patient.email} /> : null}
          {patient.address ? <ContactItem icon={<MapPin size={16} color={colors.primary} />} value={patient.address} /> : null}
        </View>
      </Card>

      <SectionHeader title="Vitals" />
      <Card>
        <VitalsGrid vitals={patient.vitals} />
      </Card>

      {patient.chief_complaint ? (
        <Card>
          <Text variant="label" color={colors.textMuted}>
            Chief complaint
          </Text>
          <Text variant="body">{patient.chief_complaint}</Text>
        </Card>
      ) : null}

      <SectionHeader title="Visit info" />
      <Card style={styles.infoCard}>
        <InfoRow label="Registered" value={relativeDay(patient.created_at)} />
        <InfoRow label="Last updated" value={formatDateTime(patient.updated_at)} />
        {patient.doctor_name ? <InfoRow label="Assigned doctor" value={`Dr. ${patient.doctor_name}`} /> : null}
        {typeof patient.consultation_fees === 'number' ? (
          <InfoRow label="Consultation fees" value={`₹${patient.consultation_fees}`} />
        ) : null}
      </Card>

      <View style={styles.actions}>
        <Button
          label="Edit patient"
          variant="secondary"
          onPress={() => router.push((`/(app)/patients/${patient.id}/edit`) as never)}
        />
        <Button
          label="Assign doctor"
          variant="secondary"
          onPress={() => router.push((`/(app)/patients/${patient.id}/transfer`) as never)}
        />
        <Button
          label="Patient reports"
          variant="secondary"
          onPress={() => router.push((`/(app)/patients/${patient.id}/reports`) as never)}
        />
        <Button
          label="Start consultation"
          icon={<Stethoscope size={18} color="#fff" />}
          onPress={() => router.push((`/(app)/consultation/${patient.id}`) as never)}
        />
        <Button
          label="View history"
          variant="secondary"
          icon={<FileText size={18} color={colors.text} />}
          onPress={() => router.push((`/(app)/patients/${patient.id}/history`) as never)}
        />
      </View>
    </Screen>
  );
}

function ContactItem({ icon, value }: { icon: React.ReactNode; value: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.contactItem}>
      <View style={[styles.contactIcon, { backgroundColor: colors.primarySoft }]}>{icon}</View>
      <Text variant="body" numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.infoRow}>
      <Text variant="caption" color={colors.textMuted}>
        {label}
      </Text>
      <Text variant="bodyStrong">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    gap: 16,
  },
  profileRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
  },
  profileBody: {
    flex: 1,
    gap: 4,
  },
  profileBadges: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  contactGrid: {
    gap: 10,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  contactIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCard: {
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actions: {
    gap: 12,
    marginTop: 8,
    paddingBottom: 24,
  },
});
