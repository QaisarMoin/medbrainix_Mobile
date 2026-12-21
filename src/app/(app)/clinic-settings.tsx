import { useMemo, useState } from 'react';
import { Alert, Modal, StyleSheet, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { settingsApi, type OrderSet, type OrderSetInput } from '@/api/endpoints/settings';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, Card, EmptyState, ErrorState, Input, Screen, SegmentedControl, Skeleton, Text, type SegmentOption } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';
import { useAuthStore } from '@/store/authStore';

type Tab = 'specialties' | 'protocols';
type FormState = { package_name: string; disease_keywords: string; target_age_group: string; min_age: string; max_age: string; doctor_advice: string; follow_up_days: string; medicinesText: string; testsText: string };
const tabs: SegmentOption<Tab>[] = [{ label: 'Clinic specialties', value: 'specialties' }, { label: 'Care protocols', value: 'protocols' }];
const emptyForm: FormState = { package_name: '', disease_keywords: '', target_age_group: 'ALL', min_age: '0', max_age: '120', doctor_advice: '', follow_up_days: '7', medicinesText: '', testsText: '' };
const toForm = (pkg?: OrderSet): FormState => ({
  package_name: pkg?.package_name || '', disease_keywords: pkg?.disease_keywords || '', target_age_group: pkg?.target_age_group || 'ALL',
  min_age: String(pkg?.min_age ?? 0), max_age: String(pkg?.max_age ?? 120), doctor_advice: pkg?.doctor_advice || '', follow_up_days: String(pkg?.follow_up_days ?? 7),
  medicinesText: (pkg?.medicines || []).map((m) => [m.name, m.dosage || '', (m.timing || []).join(','), m.food_relation || '', m.duration || '', m.medium_instructions || ''].join(' | ')).join('\n'),
  testsText: (pkg?.tests || []).map((t) => [t.name, t.category || 'Blood'].join(' | ')).join('\n'),
});
const parseMedicines = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
  const [name, dosage, timing, food_relation, duration, medium_instructions] = line.split('|').map((part) => part.trim());
  return { name, dosage, timing: (timing || 'morning').split(',').map((part) => part.trim()).filter(Boolean), food_relation: food_relation || 'After Food', duration: duration || '5 Days', medium_instructions: medium_instructions || '' };
});
const parseTests = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
  const [name, category] = line.split('|').map((part) => part.trim());
  return { name, category: category || 'Blood' };
});

export default function ClinicSettingsScreen() {
  const qc = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const isAdmin = user?.role === 'admin';
  const canManageProtocols = user?.role === 'admin' || user?.role === 'doctor';
  const [tab, setTab] = useState<Tab>('specialties');
  const [stagedTypeIds, setStagedTypeIds] = useState<number[] | null>(null);
  const [editing, setEditing] = useState<OrderSet | null | undefined>(undefined);
  const [form, setForm] = useState<FormState>(emptyForm);
  const types = useQuery({ queryKey: ['clinic-types'], queryFn: () => settingsApi.clinicTypes().then((r) => r.data) });
  const selected = useQuery({ queryKey: ['clinic-selected-types'], queryFn: () => settingsApi.selectedClinicTypes().then((r) => r.data) });
  const protocols = useQuery({ queryKey: ['clinic-order-sets'], queryFn: () => settingsApi.orderSets().then((r) => r.data), enabled: tab === 'protocols' });
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'review' | 'pediatric' | 'adult'>('all');
  const chosen = stagedTypeIds ?? selected.data ?? [];
  const visibleProtocols = useMemo(() => (protocols.data || []).filter((pkg) => {
    const q = search.trim().toLowerCase();
    if (q && !`${pkg.package_name} ${pkg.disease_keywords || ''}`.toLowerCase().includes(q)) return false;
    if (filter === 'review') return Boolean(pkg.is_review_due);
    if (filter === 'pediatric') return pkg.target_age_group === 'PEDIATRIC' || Number(pkg.max_age) <= 12;
    if (filter === 'adult') return pkg.target_age_group === 'ADULT' || (Number(pkg.min_age) >= 12 && Number(pkg.max_age) > 12);
    return true;
  }), [protocols.data, search, filter]);
  const invalidate = () => { void qc.invalidateQueries({ queryKey: ['clinic-order-sets'] }); void qc.invalidateQueries({ queryKey: ['clinic-selected-types'] }); };
  const saveTypes = useMutation({ mutationFn: () => settingsApi.saveSelectedClinicTypes(chosen), onSuccess: (r) => { setStagedTypeIds(r.data); void qc.invalidateQueries({ queryKey: ['clinic-selected-types'] }); toast.success('Clinic specialties saved'); }, onError: () => toast.error('Could not save clinic specialties') });
  const saveProtocol = useMutation({
    mutationFn: () => {
      const payload: OrderSetInput = { package_name: form.package_name.trim(), disease_keywords: form.disease_keywords, target_age_group: form.target_age_group, min_age: Number(form.min_age) || 0, max_age: Number(form.max_age) || 120, doctor_advice: form.doctor_advice, follow_up_days: Number(form.follow_up_days) || 7, medicines: parseMedicines(form.medicinesText), tests: parseTests(form.testsText) };
      return editing?.id ? settingsApi.updateOrderSet(editing.id, payload) : settingsApi.addOrderSet(payload);
    },
    onSuccess: () => { setEditing(undefined); toast.success('Care protocol saved'); invalidate(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Could not save protocol'),
  });
  const beginEdit = (pkg?: OrderSet) => { setEditing(pkg ?? null); setForm(toForm(pkg)); };
  const deleteProtocol = (pkg: OrderSet) => Alert.alert('Delete care protocol?', `“${pkg.package_name}” will be removed from the clinic.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { try { await settingsApi.deleteOrderSet(pkg.id); toast.success('Protocol deleted'); invalidate(); } catch { toast.error('Could not delete protocol'); } } }]);
  const verifyProtocol = async (pkg: OrderSet) => { try { await settingsApi.verifyOrderSet(pkg.id); toast.success('Protocol review date updated'); invalidate(); } catch { toast.error('Could not update protocol review'); } };

  return <Screen scroll padded onRefresh={() => Promise.all([types.refetch(), selected.refetch(), protocols.refetch()])} refreshing={types.isFetching || selected.isFetching || protocols.isFetching}>
    <AppHeader title="Clinic settings" fallbackRoute="/(app)/manage" />
    <SegmentedControl options={tabs} value={tab} onChange={setTab} />
    {tab === 'specialties' ? <View style={styles.section}>
      <Text variant="body">Choose the clinic specialties that should appear in patient intake and clinical workflows.</Text>
      {!isAdmin ? <Text variant="caption">Only a clinic administrator can change specialties.</Text> : null}
      {types.isLoading || selected.isLoading ? <Skeleton height={160} radius={16} /> : types.error || selected.error ? <ErrorState message="Could not load clinic specialties." onRetry={() => { void types.refetch(); void selected.refetch(); }} /> : <>
        {(types.data || []).map((item) => { const active = chosen.includes(item.id); return <Button key={item.id} label={`${active ? '✓  ' : ''}${item.name}`} variant={active ? 'primary' : 'secondary'} disabled={!isAdmin} onPress={() => setStagedTypeIds(active ? chosen.filter((id) => id !== item.id) : [...chosen, item.id])} />; })}
        {isAdmin ? <View style={styles.actions}><Button label="Discard" variant="secondary" disabled={stagedTypeIds === null} onPress={() => setStagedTypeIds(selected.data || [])} /><Button label="Save specialties" loading={saveTypes.isPending} disabled={stagedTypeIds === null || chosen.length === 0} onPress={() => saveTypes.mutate()} /></View> : null}
      </>}
    </View> : <View style={styles.section}>
      <Text variant="body">Create reusable medicine and test protocols. Matching diagnoses in a consultation can use these care plans.</Text>
      {!canManageProtocols ? <Text variant="caption">Your role can view protocols but cannot edit them.</Text> : <Button label="Add care protocol" onPress={() => beginEdit()} />}
      <Input label="Search protocols" value={search} onChangeText={setSearch} placeholder="Name or diagnosis keywords" />
      <View style={styles.filters}>{(['all', 'review', 'pediatric', 'adult'] as const).map((key) => <Button key={key} size="sm" fullWidth={false} label={{ all: 'All', review: 'Review due', pediatric: 'Pediatric', adult: 'Adult' }[key]} variant={filter === key ? 'primary' : 'secondary'} onPress={() => setFilter(key)} />)}</View>
      {protocols.isLoading ? <Skeleton height={160} radius={16} /> : protocols.error ? <ErrorState message="Could not load care protocols." onRetry={protocols.refetch} /> : visibleProtocols.length ? visibleProtocols.map((pkg) => <Card key={pkg.id} style={styles.protocol}>
        <Text variant="bodyStrong">{pkg.package_name}</Text><Text variant="caption">{pkg.target_age_group || 'ALL'} · {pkg.min_age ?? 0}–{pkg.max_age ?? 120} years · Follow-up in {pkg.follow_up_days ?? 7} days</Text>
        {pkg.disease_keywords ? <Text variant="caption">Keywords: {pkg.disease_keywords}</Text> : null}<Text variant="caption">{pkg.medicines?.length || 0} medicines · {pkg.tests?.length || 0} tests{pkg.is_review_due ? ' · Review due' : ''}</Text>
        <View style={styles.actions}>{canManageProtocols ? <><Button size="sm" fullWidth={false} variant="secondary" label="Edit" onPress={() => beginEdit(pkg)} /><Button size="sm" fullWidth={false} variant="secondary" label="Verify review" onPress={() => void verifyProtocol(pkg)} /><Button size="sm" fullWidth={false} variant="ghost" label="Delete" onPress={() => deleteProtocol(pkg)} /></> : null}</View>
      </Card>) : <EmptyState title="No care protocols" description="Add a protocol to reuse standard medicines, tests, advice, and follow-up." />}
    </View>}
    <Modal visible={editing !== undefined} animationType="slide" onRequestClose={() => setEditing(undefined)}>
      <Screen scroll keyboard padded><AppHeader title={editing?.id ? 'Edit care protocol' : 'New care protocol'} onBack={() => setEditing(undefined)} />
        <View style={styles.section}><Input label="Protocol name" value={form.package_name} onChangeText={(v) => setForm({ ...form, package_name: v })} required />
          <Input label="Diagnosis keywords (comma separated)" value={form.disease_keywords} onChangeText={(v) => setForm({ ...form, disease_keywords: v })} />
          <Text variant="label">Age group</Text><View style={styles.filters}>{(['ALL', 'ADULT', 'PEDIATRIC']).map((v) => <Button key={v} size="sm" fullWidth={false} label={v} variant={form.target_age_group === v ? 'primary' : 'secondary'} onPress={() => setForm({ ...form, target_age_group: v })} />)}</View>
          <View style={styles.actions}><Input label="Minimum age" keyboardType="numeric" value={form.min_age} onChangeText={(v) => setForm({ ...form, min_age: v })} containerStyle={styles.half} /><Input label="Maximum age" keyboardType="numeric" value={form.max_age} onChangeText={(v) => setForm({ ...form, max_age: v })} containerStyle={styles.half} /></View>
          <Input label="Doctor advice" multiline value={form.doctor_advice} onChangeText={(v) => setForm({ ...form, doctor_advice: v })} />
          <Input label="Follow-up after (days)" keyboardType="numeric" value={form.follow_up_days} onChangeText={(v) => setForm({ ...form, follow_up_days: v })} />
          <Input label="Medicines (one per line: name | dosage | morning,night | food relation | duration | instructions)" multiline value={form.medicinesText} onChangeText={(v) => setForm({ ...form, medicinesText: v })} />
          <Input label="Tests (one per line: name | category)" multiline value={form.testsText} onChangeText={(v) => setForm({ ...form, testsText: v })} />
          <Button label="Save protocol" loading={saveProtocol.isPending} disabled={!form.package_name.trim() || parseMedicines(form.medicinesText).length === 0} onPress={() => saveProtocol.mutate()} /><Button label="Cancel" variant="ghost" onPress={() => setEditing(undefined)} />
        </View>
      </Screen>
    </Modal>
  </Screen>;
}

const styles = StyleSheet.create({ section: { gap: 14, marginTop: 18 }, actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' }, filters: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' }, protocol: { gap: 9, marginBottom: 10 }, half: { flex: 1 } });
