import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { patientApi } from '@/api/endpoints/patients';
import { queryKeys } from '@/api/queryKeys';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, ErrorState, Input, Screen, Select, Skeleton, type SelectOption } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';
const genders: SelectOption[] = [{ label: 'Male', value: 'male' }, { label: 'Female', value: 'female' }, { label: 'Other', value: 'other' }];
export default function EditPatientScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const router = useRouter(); const qc = useQueryClient();
  const query = useQuery({ queryKey: queryKeys.patient(id), queryFn: () => patientApi.getById(id).then((r) => r.data), enabled: Boolean(id) });
  const [form, setForm] = useState({ name: '', age: '', gender: 'other', phone: '', email: '', address: '' });
  // Populate the edit form after its patient record loads.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const p = query.data; if (p) setForm({ name: p.name || '', age: String(p.age || ''), gender: p.gender || 'other', phone: p.phone || '', email: p.email || '', address: p.address || '' }); }, [query.data]);
  const save = useMutation({ mutationFn: () => patientApi.update(id, form), onSuccess: () => { toast.success('Patient details updated'); void qc.invalidateQueries({ queryKey: queryKeys.patient(id) }); void qc.invalidateQueries({ queryKey: queryKeys.patients({}) }); router.back(); }, onError: (e) => toast.error(e instanceof Error ? e.message : 'Could not update patient') });
  if (query.isLoading) return <Screen padded><Skeleton height={300} radius={16} /></Screen>;
  if (query.error || !query.data) return <Screen padded><AppHeader title="Edit patient" onBack={() => router.back()} /><ErrorState message="Could not load patient." onRetry={query.refetch} /></Screen>;
  return <Screen scroll keyboard padded><AppHeader title="Edit patient" onBack={() => router.back()} /><View style={styles.form}><Input label="Name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} /><Input label="Age" keyboardType="numeric" value={form.age} onChangeText={(age) => setForm({ ...form, age })} /><Select label="Gender" options={genders} value={form.gender} onChange={(gender) => setForm({ ...form, gender })} /><Input label="Phone" keyboardType="phone-pad" value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} /><Input label="Email" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={(email) => setForm({ ...form, email })} /><Input label="Address" multiline value={form.address} onChangeText={(address) => setForm({ ...form, address })} /><Button label="Save patient" loading={save.isPending} disabled={!form.name.trim()} onPress={() => save.mutate()} /></View></Screen>;
}
const styles = StyleSheet.create({ form: { gap: 14 } });
