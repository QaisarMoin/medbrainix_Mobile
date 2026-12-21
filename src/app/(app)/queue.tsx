import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { queueApi } from '@/api/endpoints/queue';
import { patientApi } from '@/api/endpoints/patients';
import { queryKeys } from '@/api/queryKeys';
import { PageHeader } from '@/components/layout/PageHeader';
import { PatientCard } from '@/components/patient/PatientCard';
import { Button, EmptyState, ErrorState, Screen, SearchBar, SegmentedControl, Skeleton, Text, type SegmentOption } from '@/components/ui';
import { useAuthStore } from '@/store/authStore';
import { showToast } from '@/components/feedback/toastStore';

type QueueFilter = 'all' | 'waiting' | 'in_progress' | 'completed';

const filterOptions: SegmentOption<QueueFilter>[] = [
  { label: 'All', value: 'all' },
  { label: 'Waiting', value: 'waiting' },
  { label: 'In progress', value: 'in_progress' },
  { label: 'Done', value: 'completed' },
];

const statusActions: Record<string, { label: string; next: string; variant: 'primary' | 'secondary' | 'ghost' }> = {
  in: { label: 'Start', next: 'in progress', variant: 'primary' },
  'in progress': { label: 'Complete', next: 'completed', variant: 'primary' },
  hold: { label: 'Resume', next: 'in progress', variant: 'secondary' },
  completed: { label: 'Reopen', next: 'in', variant: 'ghost' },
  cancelled: { label: 'Reopen', next: 'in', variant: 'ghost' },
};

export default function QueueScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const clinicId = user?.clinic_id;
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [showAllRecords, setShowAllRecords] = useState(false);
  const [recordSearch, setRecordSearch] = useState('');
  const [debouncedRecordSearch, setDebouncedRecordSearch] = useState('');
  const [recordPage, setRecordPage] = useState(1);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedRecordSearch(recordSearch.trim());
      setRecordPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [recordSearch]);

  const {
    data: queueData,
    isLoading,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['queue-today', clinicId, user?.id, user?.role, showAllRecords, recordPage, debouncedRecordSearch, filter],
    queryFn: async () => {
      if (isAdmin && showAllRecords) {
        const status = filter === 'waiting' ? 'in' : filter === 'in_progress' ? 'in progress' : filter === 'completed' ? 'completed' : undefined;
        const response = await patientApi.getAllAdmin({
          page: recordPage,
          limit: 15,
          search: debouncedRecordSearch || undefined,
          status,
        });
        return { queue: response.data.patients ?? [], total: response.data.pagination?.totalItems ?? 0, totalPages: response.data.pagination?.totalPages ?? 1 };
      }

      // Match the website's today-only patient list for the live queue.
      const response = await patientApi.getAll({ page: 1, limit: 100, todayOnly: true, source: 'Mobile Queue' });
      const patients = response.data.patients ?? [];
      const queue = patients
        .filter((patient) => !['cancelled', 'historical', 'hold'].includes(String(patient.status).toLowerCase()))
        .map((patient, index) => ({
          ...patient,
          status: patient.status || 'in',
          queue_position: patient.queue_position ?? index + 1,
        }));
      return {
        queue,
        total: queue.length,
        totalPages: 1,
      };
    },
    enabled: Boolean(clinicId),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ patientId, status }: { patientId: number; status: string }) => queueApi.updateStatus(patientId, status),
    onSuccess: () => {
      showToast({ message: 'Queue status updated', type: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['queue-today', clinicId] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.patients({}) });
    },
    onError: () => {
      showToast({ message: 'Failed to update status', type: 'error' });
    },
  });

  const queue = queueData?.queue ?? [];
  const filteredQueue =
    filter === 'all'
      ? queue
      : queue.filter((item) => {
          if (filter === 'waiting') return item.status === 'in';
          if (filter === 'in_progress') return item.status === 'in progress';
          return item.status === filter;
        });

  return (
    <Screen scroll padded onRefresh={refetch} refreshing={isFetching && !isLoading}>
      <PageHeader title="Queue" subtitle="Today's patient queue" name={user?.name} avatarUri={user?.profile_picture} />

      {isAdmin ? (
        <View style={styles.modeButtons}>
          <Button label="Today's Queue" variant={!showAllRecords ? 'primary' : 'secondary'} fullWidth={false} style={styles.modeButton} onPress={() => { setRecordPage(1); setShowAllRecords(false); }} />
          <Button label="All Records" variant={showAllRecords ? 'primary' : 'secondary'} fullWidth={false} style={styles.modeButton} onPress={() => { setRecordPage(1); setShowAllRecords(true); }} />
        </View>
      ) : null}

      {showAllRecords && isAdmin ? <SearchBar value={recordSearch} onChangeText={setRecordSearch} placeholder="Search all clinic patients" /> : null}
      <SegmentedControl options={filterOptions} value={filter} onChange={(value) => { setRecordPage(1); setFilter(value); }} />

      {isLoading ? (
        <View style={styles.list}>
          <Skeleton height={84} borderRadius={16} />
          <Skeleton height={84} borderRadius={16} />
          <Skeleton height={84} borderRadius={16} />
        </View>
      ) : error ? (
        <ErrorState message={showAllRecords ? 'Could not load all clinic records.' : 'Could not load queue.'} onRetry={refetch} />
      ) : filteredQueue.length === 0 ? (
        <EmptyState
          title={showAllRecords ? 'No patient records found' : 'Queue is empty'}
          description={showAllRecords ? 'Try a different search or status filter.' : 'No patients match the selected filter.'}
          actionLabel="Add patient"
          onAction={() => router.push('/(app)/patients/new' as never)}
        />
      ) : (
        <View style={styles.list}>
          {filteredQueue.map((item) => {
            const action = statusActions[item.status] || statusActions.in;
            return (
              <PatientCard
                key={item.id}
                patient={{
                  id: item.id,
                  name: item.name,
                  age: item.age,
                  gender: item.gender,
                  status: item.status,
                  queue_status: item.status,
                  queue_position: item.queue_position,
                  doctor_name: item.doctor_name,
                  chief_complaint: item.chief_complaint,
                  created_at: item.created_at ?? new Date().toISOString(),
                  queue_entered_at: item.queue_entered_at,
                }}
                onPress={() => router.push((`/(app)/patients/${item.id}`) as never)}
                showQueueStatus
                right={showAllRecords ? undefined :
                  <View style={styles.actions}>
                    <Button
                      label={action.label}
                      variant={action.variant}
                      size="sm"
                      fullWidth={false}
                      loading={updateStatusMutation.isPending && updateStatusMutation.variables?.patientId === item.id}
                      onPress={() => updateStatusMutation.mutate({ patientId: item.id, status: action.next })}
                    />
                    {item.status === 'in' || item.status === 'in progress' ? (
                      <Button
                        label="Hold"
                        variant="ghost"
                        size="sm"
                        fullWidth={false}
                        onPress={() => updateStatusMutation.mutate({ patientId: item.id, status: 'hold' })}
                      />
                    ) : null}
                  </View>
                }
              />
            );
          })}
          {showAllRecords && queueData?.totalPages && queueData.totalPages > 1 ? (
            <View style={styles.pagination}>
              <Button label="Previous" variant="secondary" size="sm" fullWidth={false} disabled={recordPage <= 1 || isFetching} onPress={() => setRecordPage((page) => Math.max(1, page - 1))} />
              <Text variant="caption">Page {recordPage} of {queueData.totalPages} · {queueData.total} patients</Text>
              <Button label="Next" variant="secondary" size="sm" fullWidth={false} disabled={recordPage >= queueData.totalPages || isFetching} onPress={() => setRecordPage((page) => Math.min(queueData.totalPages ?? page, page + 1))} />
            </View>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  actions: {
    gap: 6,
    alignItems: 'flex-end',
  },
  modeButtons: { flexDirection: 'row', gap: 10 },
  modeButton: { flex: 1 },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 8 },
});
