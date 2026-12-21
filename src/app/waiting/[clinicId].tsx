import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { queueApi } from '@/api/endpoints/queue';
import { AppHeader } from '@/components/layout/AppHeader';
import { Card, ErrorState, Input, Screen, Skeleton, Text } from '@/components/ui';
export default function WaitingScreen() {
  const { clinicId, phone: initialPhone } = useLocalSearchParams<{ clinicId: string; phone?: string }>(); const router = useRouter(); const [phone, setPhone] = useState(initialPhone || '');
  const validPhone = phone.replace(/[^0-9]/g, '').length >= 10;
  const query = useQuery({ queryKey: ['public-waiting', clinicId, phone], queryFn: () => queueApi.verify(phone).then((r) => r.data), enabled: validPhone, refetchInterval: 20000 });
  return <Screen scroll padded><AppHeader title="Waiting room" onBack={() => router.back()} /><Text variant="h2">Your visit status</Text><Text variant="body" style={styles.subtitle}>Enter the phone number used for registration to check your queue position.</Text><Input label="Phone number" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
    {query.isFetching ? <Skeleton height={140} radius={16} /> : query.error ? <ErrorState message="We could not find an active visit for that number." onRetry={query.refetch} /> : query.data ? <Card style={styles.card}><Text variant="eyebrow">PATIENT</Text><Text variant="h2">{query.data.patient_name}</Text><Text variant="body">Status: {query.data.status || 'Waiting'}</Text>{query.data.queue_position ? <View style={styles.position}><Text variant="caption">QUEUE POSITION</Text><Text variant="h1">#{query.data.queue_position}</Text></View> : null}{query.data.doctor_name ? <Text variant="caption">Doctor: {query.data.doctor_name}</Text> : null}<Text variant="caption">This page refreshes automatically.</Text></Card> : null}
  </Screen>;
}
const styles = StyleSheet.create({ subtitle: { marginTop: 6, marginBottom: 18 }, card: { gap: 12, marginTop: 18 }, position: { alignItems: 'center', padding: 18, borderRadius: 16, backgroundColor: '#f2faf9' } });
