import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Modal, StyleSheet, View } from 'react-native';

import { settingsApi, type CatalogInput } from '@/api/endpoints/settings';
import { queryKeys } from '@/api/queryKeys';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, Card, EmptyState, Input, Screen, SegmentedControl, Text, type SegmentOption } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';

type Kind = 'medicines' | 'tests';
const options: SegmentOption<Kind>[] = [{ label: 'Medicines', value: 'medicines' }, { label: 'Tests', value: 'tests' }];

export default function CatalogScreen() {
  const qc = useQueryClient();
  const [kind, setKind] = useState<Kind>('medicines');
  const [editing, setEditing] = useState<{ id?: number; form: CatalogInput } | null>(null);
  const query = useQuery({ queryKey: queryKeys.catalog(kind), queryFn: () => kind === 'medicines' ? settingsApi.medicines().then((r) => r.data) : settingsApi.tests().then((r) => r.data) });
  const save = useMutation({
    mutationFn: () => editing?.id ? (kind === 'medicines' ? settingsApi.updateMedicine(editing.id, editing.form) : settingsApi.updateTest(editing.id, editing.form)) : (kind === 'medicines' ? settingsApi.addMedicine(editing!.form) : settingsApi.addTest(editing!.form)),
    onSuccess: () => { toast.success('Catalog saved'); setEditing(null); void qc.invalidateQueries({ queryKey: queryKeys.catalog(kind) }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Could not save catalog item'),
  });
  const remove = (id: number) => Alert.alert('Delete item?', 'This item will be removed from the clinic catalog.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => {
      try { if (kind === 'medicines') await settingsApi.deleteMedicine(id); else await settingsApi.deleteTest(id); toast.success('Item deleted'); void qc.invalidateQueries({ queryKey: queryKeys.catalog(kind) }); }
      catch { toast.error('Could not delete item'); }
    } },
  ]);
  return (
    <Screen scroll padded onRefresh={query.refetch} refreshing={query.isFetching && !query.isLoading}>
      <AppHeader title="Medicines and tests" fallbackRoute="/(app)/manage" />
      <SegmentedControl options={options} value={kind} onChange={setKind} />
      <Button label={kind === 'medicines' ? 'Add medicine' : 'Add test'} style={styles.add} onPress={() => setEditing({ form: { name: '' } })} />
      {!query.data?.length ? <EmptyState title="Catalog is empty" description="Clinic-specific entries can be added here." /> : <View style={styles.list}>{query.data.map((item) => (
        <Card key={item.id} style={styles.row}><View style={styles.body}><Text variant="bodyStrong">{item.name}</Text><Text variant="caption">{[item.category, item.dosage, item.instructions].filter(Boolean).join(' · ')}</Text></View><Button size="sm" fullWidth={false} variant="secondary" label="Edit" onPress={() => setEditing({ id: item.id, form: { name: item.name, category: item.category || '', dosage: item.dosage || '', instructions: item.instructions || '' } })} /><Button size="sm" fullWidth={false} variant="ghost" label="Delete" onPress={() => remove(item.id)} /></Card>
      ))}</View>}
      <Modal visible={Boolean(editing)} transparent animationType="slide" onRequestClose={() => setEditing(null)}>
        <View style={styles.backdrop}><View style={styles.modal}><Text variant="h3">{editing?.id ? 'Edit' : 'Add'} {kind === 'medicines' ? 'medicine' : 'test'}</Text>
          <Input label="Name" value={editing?.form.name || ''} onChangeText={(name) => setEditing((v) => v ? { ...v, form: { ...v.form, name } } : v)} />
          <Input label="Category (optional)" value={editing?.form.category || ''} onChangeText={(category) => setEditing((v) => v ? { ...v, form: { ...v.form, category } } : v)} />
          {kind === 'medicines' ? <Input label="Dosage (optional)" value={editing?.form.dosage || ''} onChangeText={(dosage) => setEditing((v) => v ? { ...v, form: { ...v.form, dosage } } : v)} /> : null}
          <Input label="Instructions (optional)" value={editing?.form.instructions || ''} onChangeText={(instructions) => setEditing((v) => v ? { ...v, form: { ...v.form, instructions } } : v)} />
          <Button label="Save" loading={save.isPending} disabled={!editing?.form.name.trim()} onPress={() => save.mutate()} /><Button label="Cancel" variant="ghost" onPress={() => setEditing(null)} />
        </View></View>
      </Modal>
    </Screen>
  );
}
const styles = StyleSheet.create({ add: { marginVertical: 14 }, list: { gap: 10 }, row: { flexDirection: 'row', alignItems: 'center', gap: 9 }, body: { flex: 1 }, backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,.45)' }, modal: { padding: 22, gap: 12, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: '#fff' } });
