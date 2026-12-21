import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { CalendarDays, Users, Stethoscope, IndianRupee, Plus } from 'lucide-react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useState } from 'react';

import { patientApi } from '@/api/endpoints/patients';
import { statsApi } from '@/api/endpoints/stats';
import { queryKeys } from '@/api/queryKeys';
import { PageHeader } from '@/components/layout/PageHeader';
import { PatientCard } from '@/components/patient/PatientCard';
import { Button, Card, ErrorState, Screen, SectionHeader, Skeleton, StatCard, Text } from '@/components/ui';
import { palette } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/authStore';
import { compactNumber, inr } from '@/utils/format';

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const isDoctor = user?.role === 'doctor';
  const { width: windowWidth } = useWindowDimensions();
  const [chartPeriod, setChartPeriod] = useState<'week' | 'month'>('month');

  const {
    data: stats,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: [...queryKeys.dashboard, user?.clinic_id, user?.id, user?.role],
    queryFn: () => statsApi.dashboard().then((res) => res.data),
  });

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  if (error && !isLoading) {
    return (
      <Screen padded>
        <PageHeader title="Dashboard" name={user?.name} />
        <ErrorState message="Could not load dashboard stats." onRetry={refetch} />
      </Screen>
    );
  }

  return (
    <Screen scroll padded onRefresh={refetch} refreshing={isLoading}>
      <PageHeader
        eyebrow={greeting()}
        title={user?.name ?? 'Doctor'}
        subtitle={user?.clinic_info?.name ?? 'Your clinic'}
        name={user?.name}
        avatarUri={user?.profile_picture}
      />

      <View style={styles.actions}>
        <Button
          label="New patient"
          icon={<Plus size={18} color="#fff" />}
          onPress={() => router.push('/(app)/patients/new' as never)}
          style={styles.actionButton}
        />
        <Button
          label="Queue"
          variant="secondary"
          icon={<CalendarDays size={18} color={colors.text} />}
          onPress={() => router.push('/queue')}
          style={styles.actionButton}
        />
      </View>

      {Number(user?.tutorial_completed) !== 1 ? (
        <Card tone="primary" style={styles.tutorialCard}>
          <View style={styles.tutorialCopy}>
            <Text variant="bodyStrong">New to MedBrainix?</Text>
            <Text variant="caption" color={colors.textMuted}>Take the quick tour of patient intake and consultations.</Text>
          </View>
          <Button label="Start tour" size="sm" fullWidth={false} onPress={() => router.push('/tutorial' as never)} />
        </Card>
      ) : null}

      {isLoading ? (
        <SkeletonGrid />
      ) : (
        <View style={styles.statsGrid}>
          <StatCard
            label="Today's patients"
            value={compactNumber(stats?.patients.today ?? 0)}
            hint={`${compactNumber(stats?.patients.total ?? 0)} total`}
            icon={<Users size={18} color={colors.primary} />}
            accent={colors.primary}
          />
          <StatCard
            label="Consultations"
            value={compactNumber(stats?.consultations.total ?? 0)}
            hint={`${compactNumber(isDoctor ? stats?.consultations.todayMe : stats?.consultations.todayAll)} today`}
            icon={<Stethoscope size={18} color={palette.violet[500]} />}
            accent={palette.violet[500]}
          />
          <StatCard
            label="Revenue today"
            value={inr(isDoctor ? stats?.revenue.todayMe ?? 0 : stats?.revenue.todayAll ?? 0)}
            hint={isDoctor ? 'Your collections today' : 'Clinic collections today'}
            icon={<IndianRupee size={18} color={palette.emerald[500]} />}
            accent={palette.emerald[500]}
          />
          <StatCard
            label="Registrations"
            value={compactNumber(isDoctor ? stats?.registrations.todayMe ?? 0 : stats?.registrations.todayAll ?? 0)}
            hint="Today"
            icon={<CalendarDays size={18} color={palette.sky[500]} />}
            accent={palette.sky[500]}
          />
        </View>
      )}

      {!isLoading && stats ? (
        <View style={styles.chartSection}>
          <SectionHeader
            title="Patient registrations"
            action={(
              <View style={styles.periodSwitch}>
                {(['week', 'month'] as const).map((period) => (
                  <Pressable key={period} onPress={() => setChartPeriod(period)} style={[styles.periodButton, chartPeriod === period && { backgroundColor: colors.primary }]}>
                    <Text variant="caption" color={chartPeriod === period ? '#fff' : colors.textMuted}>{period === 'week' ? 'Week' : 'Month'}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          />
          <Card style={styles.chartCard}>
            <Text variant="caption" color={colors.textMuted}>{chartPeriod === 'month' ? `Jan – Dec ${new Date().getFullYear()}` : 'Last 7 days'}</Text>
            <RegistrationChart period={chartPeriod} data={chartPeriod === 'month' ? stats.chart?.monthly ?? [] : stats.chart?.weekly ?? []} width={Math.max(260, windowWidth - 64)} color={colors.primary} muted={colors.textMuted} />
          </Card>
          <View style={styles.summaryRow}>
            <Card style={styles.summaryCard}>
              <Text variant="caption" color={colors.textMuted}>Active staff</Text>
              <Text variant="h2">{compactNumber(stats.staff?.active ?? 0)}</Text>
            </Card>
            <Card style={styles.summaryCard}>
              <Text variant="caption" color={colors.textMuted}>Total patients</Text>
              <Text variant="h2">{compactNumber(stats.patients?.total ?? 0)}</Text>
            </Card>
          </View>
        </View>
      ) : null}

      <SectionHeader
        title="Quick queue"
        action={<Button label="View all" variant="ghost" size="sm" fullWidth={false} onPress={() => router.push('/queue')} />}
      />
      <QuickQueue />
    </Screen>
  );
}

function RegistrationChart({ data, period, width, color, muted }: { data: { name?: string; value?: number; month?: number; date?: string; count?: number }[]; period: 'week' | 'month'; width: number; color: string; muted: string }) {
  const chartWidth = Math.min(width, 620);
  const chartHeight = 154;
  const padding = { top: 12, right: 12, bottom: 24, left: 28 };
  const innerWidth = chartWidth - padding.left - padding.right;
  const innerHeight = chartHeight - padding.top - padding.bottom;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const labels = period === 'month' ? monthNames : Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    return date.toLocaleDateString('en', { weekday: 'short' });
  });
  const values = labels.map((_, index) => {
    const row = period === 'month'
      ? data.find((item) => Number(item.month) === index + 1)
      : (() => {
          const date = new Date();
          date.setDate(date.getDate() - (6 - index));
          const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
          return data.find((item) => item.date?.slice(0, 10) === key);
        })();
    return Math.max(0, Number(row?.count ?? row?.value ?? 0) || 0);
  });
  const max = Math.max(...values, 1);
  const points = values.map((value, index) => ({
    x: padding.left + (index / (values.length - 1)) * innerWidth,
    y: padding.top + innerHeight - (value / max) * innerHeight,
  }));
  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');

  return (
    <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
      {[0, 0.5, 1].map((fraction) => {
        const y = padding.top + innerHeight * (1 - fraction);
        return <Line key={fraction} x1={padding.left} x2={chartWidth - padding.right} y1={y} y2={y} stroke={muted} strokeOpacity={0.22} strokeDasharray="3 4" />;
      })}
      <Path d={path} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      {points.map((point, index) => <Circle key={index} cx={point.x} cy={point.y} r={3} fill={color} />)}
      {labels.map((label, index) => period === 'week' || index % 2 === 0 ? (
        <SvgText key={`${label}-${index}`} x={points[index].x} y={chartHeight - 4} fill={muted} fontSize={9} textAnchor="middle">{label}</SvgText>
      ) : null)}
    </Svg>
  );
}

function SkeletonGrid() {
  return (
    <View style={styles.statsGrid}>
      <Skeleton width="48%" height={108} radius={16} />
      <Skeleton width="48%" height={108} radius={16} />
      <Skeleton width="48%" height={108} radius={16} />
      <Skeleton width="48%" height={108} radius={16} />
    </View>
  );
}

function QuickQueue() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const clinicId = user?.clinic_id;

  const { data, isLoading } = useQuery({
    queryKey: ['queue-today', clinicId, user?.id, user?.role],
    queryFn: async () => {
      const response = await patientApi.getAll({ page: 1, limit: 30, todayOnly: true, source: 'Mobile Dashboard' });
      return (response.data.patients ?? [])
        .filter((patient) => !['completed', 'cancelled', 'historical', 'hold'].includes(String(patient.status).toLowerCase()))
        .slice(0, 5);
    },
    enabled: Boolean(clinicId),
  });

  if (isLoading) {
    return (
      <View style={styles.skeletonList}>
        <Skeleton height={80} borderRadius={16} />
        <Skeleton height={80} borderRadius={16} />
      </View>
    );
  }

  if (!data?.length) {
    return (
      <Card style={styles.emptyCard}>
        <Text variant="body" color={colors.textMuted} align="center">
          No patients in queue right now.
        </Text>
        <Button label="Add a patient" variant="ghost" onPress={() => router.push('/(app)/patients/new' as never)} />
      </Card>
    );
  }

  return (
    <View style={styles.queueList}>
      {data.map((patient) => (
        <PatientCard
          key={patient.id}
          patient={{
            id: patient.id,
            name: patient.name,
            age: patient.age,
            gender: patient.gender,
            status: patient.status,
            queue_status: patient.status,
            queue_position: patient.queue_position,
            doctor_name: patient.doctor_name,
            chief_complaint: patient.chief_complaint,
            created_at: patient.created_at ?? new Date().toISOString(),
            queue_entered_at: patient.queue_entered_at,
          }}
          onPress={() => router.push((`/(app)/patients/${patient.id}`) as never)}
          showQueueStatus
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  tutorialCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  tutorialCopy: { flex: 1, gap: 4 },
  actionButton: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  chartSection: { gap: 4 },
  periodSwitch: { flexDirection: 'row', gap: 4 },
  periodButton: { borderRadius: 12, paddingVertical: 6, paddingHorizontal: 10 },
  chartCard: { gap: 10, paddingBottom: 8 },
  summaryRow: { flexDirection: 'row', gap: 12 },
  summaryCard: { flex: 1, gap: 6 },
  skeletonList: {
    gap: 12,
  },
  emptyCard: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 24,
  },
  queueList: {
    gap: 12,
  },
});
