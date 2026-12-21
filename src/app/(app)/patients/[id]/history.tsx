import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View, Pressable } from 'react-native';

import { consultationApi } from '@/api/endpoints/consultations';
import { queryKeys } from '@/api/queryKeys';
import { AppHeader } from '@/components/layout/AppHeader';
import { Badge, Card, EmptyState, ErrorState, Screen, Skeleton, Text } from '@/components/ui';
import { useAppTheme } from '@/hooks/useAppTheme';
import { formatDateTime } from '@/utils/format';

export default function PatientHistoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const query = useQuery({
    queryKey: queryKeys.consultations(id, 1),
    queryFn: () => consultationApi.byPatient(id, { page: 1, limit: 20 }).then((res) => res.data),
    enabled: Boolean(id),
  });
  return (
    <Screen scroll padded onRefresh={query.refetch} refreshing={query.isFetching && !query.isLoading}>
      <AppHeader title="Visit history" onBack={() => router.back()} />
      {query.isLoading ? <View style={styles.list}><Skeleton height={105} radius={16} /><Skeleton height={105} radius={16} /></View>
        : query.error ? <ErrorState message="Could not load consultation history." onRetry={query.refetch} />
        : !query.data?.consultations?.length ? <EmptyState title="No saved visits" description="Saved consultations will appear here." />
        : <View style={styles.list}>{query.data.consultations.map((visit) => (
          <Pressable key={visit.id} onPress={() => router.push(('/consultations/' + visit.id) as never)}>
            <Card style={styles.card}>
              <View style={styles.row}><Text variant="bodyStrong">{formatDateTime(visit.created_at)}</Text><Badge label={visit.status || 'Saved'} /></View>
              <Text variant="body">{visit.diagnosis_provisional || 'Consultation'}</Text>
              {visit.diagnosis_notes ? <Text variant="caption" color={colors.textMuted} numberOfLines={2}>{visit.diagnosis_notes}</Text> : null}
            </Card>
          </Pressable>
        ))}</View>}
    </Screen>
  );
}
const styles = StyleSheet.create({ list: { gap: 12 }, card: { gap: 8 }, row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' } });
