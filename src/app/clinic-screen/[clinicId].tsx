import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { publicApi } from '@/api/endpoints/public';
import { queueApi } from '@/api/endpoints/queue';
import { Card, Screen, Skeleton, Text } from '@/components/ui';
export default function ClinicScreen() {
  const { clinicId } = useLocalSearchParams<{ clinicId: string }>();
  const clinic = useQuery({ queryKey: ['clinic-display-profile', clinicId], queryFn: () => publicApi.clinic(clinicId).then((r) => r.data), enabled: Boolean(clinicId) });
  const queue = useQuery({ queryKey: ['clinic-display-queue', clinicId], queryFn: () => queueApi.clinicScreen(clinicId).then((r) => r.data), enabled: Boolean(clinicId), refetchInterval: 15000 });
  const people = queue.data?.doctors?.flatMap((doctor) => doctor.queue || []) ?? queue.data?.queue ?? [];
  return <Screen scroll padded onRefresh={queue.refetch} refreshing={queue.isFetching}><Text variant="h1" align="center" style={styles.title}>{queue.data?.clinic?.name || clinic.data?.name || 'Clinic queue'}</Text><Text variant="body" align="center">Live patient queue</Text>
    {clinic.isLoading || queue.isLoading ? <><Skeleton height={80} radius={16} /><Skeleton height={80} radius={16} /></> : people.length ? people.map((item, index) => <Card key={item.id} style={styles.card}><View style={styles.row}><Text variant="h3">#{item.queue_position || index + 1}</Text><View style={styles.body}><Text variant="bodyStrong">{item.name}</Text><Text variant="caption">{item.doctor_name || 'Clinic team'} · {item.status}</Text></View></View></Card>) : <Text variant="body" align="center" style={styles.empty}>No patients are waiting right now.</Text>}
  </Screen>;
}
const styles = StyleSheet.create({ title: { marginTop: 20, marginBottom: 8 }, card: { marginTop: 12 }, row: { flexDirection: 'row', alignItems: 'center', gap: 18 }, body: { flex: 1 }, empty: { marginTop: 48 } });
