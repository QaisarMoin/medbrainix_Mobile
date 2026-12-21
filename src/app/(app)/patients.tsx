import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { patientApi } from '@/api/endpoints/patients';
import { queryKeys } from '@/api/queryKeys';
import { PageHeader } from '@/components/layout/PageHeader';
import { PatientCard } from '@/components/patient/PatientCard';
import {
  Button,
  EmptyState,
  ErrorState,
  Screen,
  SearchBar,
  SegmentedControl,
  Skeleton,
  Text,
  type SegmentOption,
} from '@/components/ui';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/authStore';

type PatientFilter = 'all' | 'today' | 'waiting' | 'completed';

const filterOptions: SegmentOption<PatientFilter>[] = [
  { label: 'All', value: 'all' },
  { label: 'Today', value: 'today' },
  { label: 'Waiting', value: 'waiting' },
  { label: 'Done', value: 'completed' },
];

export default function PatientsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === 'admin';

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<PatientFilter>('all');
  const [page, setPage] = useState(1);

  const params = {
    page,
    limit: 15,
    search: search.trim(),
    todayOnly: filter === 'today',
    status: filter === 'waiting' ? 'in' : filter === 'completed' ? 'completed' : 'all',
  };

  const fetchPatients = useCallback(() => {
    const api = isAdmin ? patientApi.getAllAdmin : patientApi.getAll;
    return api(params).then((res) => res.data);
  }, [isAdmin, params.page, params.limit, params.search, params.todayOnly, params.status]);

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: isAdmin ? queryKeys.patientsAdmin(params) : queryKeys.patients(params),
    queryFn: fetchPatients,
  });

  const patients = data?.patients ?? [];
  const pagination = data?.pagination;

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleFilterChange = (value: PatientFilter) => {
    setFilter(value);
    setPage(1);
  };

  return (
    <Screen
      scroll
      padded
      onRefresh={refetch}
      refreshing={isFetching && !isLoading}
      footer={
        <View style={[styles.fabWrap, { backgroundColor: colors.background }]}>
          <Button
            label="New patient"
            icon={<Plus size={18} color="#fff" />}
            onPress={() => router.push('/(app)/patients/new' as never)}
          />
        </View>
      }
    >
      <PageHeader title="Patients" subtitle="Manage clinic patients" name={user?.name} />

      <SearchBar value={search} onChangeText={handleSearch} placeholder="Search by name or phone" />

      <SegmentedControl options={filterOptions} value={filter} onChange={handleFilterChange} />

      {isLoading ? (
        <View style={styles.list}>
          <Skeleton height={84} borderRadius={16} />
          <Skeleton height={84} borderRadius={16} />
          <Skeleton height={84} borderRadius={16} />
          <Skeleton height={84} borderRadius={16} />
        </View>
      ) : error ? (
        <ErrorState message="Could not load patients." onRetry={refetch} />
      ) : patients.length === 0 ? (
        <EmptyState
          title="No patients found"
          description={search ? 'Try a different search term.' : 'Get started by registering your first patient.'}
          actionLabel="Register patient"
          onAction={() => router.push('/(app)/patients/new' as never)}
        />
      ) : (
        <>
          <View style={styles.list}>
            {patients.map((patient) => (
              <PatientCard
                key={patient.id}
                patient={patient}
                onPress={() => router.push((`/(app)/patients/${patient.id}`) as never)}
                showQueueStatus
              />
            ))}
          </View>

          {pagination && pagination.totalPages > 1 && (
            <View style={styles.pagination}>
              <Button
                label="Previous"
                variant="secondary"
                onPress={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isFetching}
                style={styles.pageButton}
              />
              <Text variant="bodyStrong" color={colors.textMuted}>
                {page} / {pagination.totalPages}
              </Text>
              <Button
                label="Next"
                variant="secondary"
                onPress={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={page >= pagination.totalPages || isFetching}
                style={styles.pageButton}
              />
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  fabWrap: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  pageButton: {
    flex: 1,
  },
});
