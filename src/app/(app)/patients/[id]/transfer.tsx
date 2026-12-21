import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { patientApi } from '@/api/endpoints/patients';
import { staffApi } from '@/api/endpoints/staff';
import { queryKeys } from '@/api/queryKeys';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, Card, EmptyState, Input, Screen, Select, Skeleton, Text, type SelectOption } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';
import { formatDateTime } from '@/utils/format';
export default function PatientTransferScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const router = useRouter(); const qc = useQueryClient();
  const doctors = useQuery({ queryKey: queryKeys.staff('doctors'), queryFn: () => staffApi.doctors().then((r) => r.data.doctors ?? []) });
  const history = useQuery({ queryKey: ['patient-transfers', id], queryFn: () => patientApi.transferHistory(id).then((r) => r.data), enabled: Boolean(id) });
  const options: SelectOption[] = (doctors.data || []).map((d) => ({ label: d.name, value: String(d.id) }));
  const [doctor, setDoctor] = useState(''); const [reason, setReason] = useState(''); const [notes, setNotes] = useState('');
  const selectedDoctor = doctor || options[0]?.value || '';
  const transfer = useMutation({ mutationFn: () => patientApi.assignDoctor(id, { to_doctor_id: selectedDoctor, reason, notes }), onSuccess: () => { toast.success('Patient assigned to doctor'); setReason(''); setNotes(''); void qc.invalidateQueries({ queryKey: queryKeys.patient(id) }); void qc.invalidateQueries({ queryKey: ['patient-transfers', id] }); }, onError: (e) => toast.error(e instanceof Error ? e.message : 'Could not assign patient') });
  return <Screen scroll keyboard padded onRefresh={history.refetch} refreshing={history.isFetching}><AppHeader title="Assign doctor" onBack={() => router.back()} /><Card style={styles.form}><Text variant="body">Choose a doctor and record the reason for the transfer.</Text>{doctors.isLoading ? <Skeleton height={56} radius={12} /> : <Select label="Assign to" options={options} value={selectedDoctor} onChange={setDoctor} />}<Input label="Reason (optional)" value={reason} onChangeText={setReason} /><Input label="Notes (optional)" multiline value={notes} onChangeText={setNotes} /><Button label="Assign patient" loading={transfer.isPending} disabled={!selectedDoctor} onPress={() => transfer.mutate()} /></Card><Text variant="h3" style={styles.heading}>Transfer history</Text>{history.isLoading ? <Skeleton height={100} radius={16} /> : history.data?.length ? <View style={styles.list}>{history.data.map((item) => <Card key={item.id} style={styles.item}><Text variant="bodyStrong">{item.from_doctor_name || 'Clinic'} → {item.to_doctor_name || 'Doctor'}</Text><Text variant="caption">{item.reason || 'No reason recorded'}{item.transferred_at ? ' · ' + formatDateTime(item.transferred_at) : ''}</Text>{item.notes ? <Text variant="caption">{item.notes}</Text> : null}</Card>)}</View> : <EmptyState title="No transfer history" description="Doctor changes will be listed here." />}</Screen>;
}
const styles = StyleSheet.create({ form: { gap: 12 }, heading: { marginTop: 24, marginBottom: 10 }, list: { gap: 10 }, item: { gap: 6 } });
