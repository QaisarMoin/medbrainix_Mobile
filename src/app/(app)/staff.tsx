import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Modal, StyleSheet, View } from 'react-native';

import { staffApi, type StaffInput } from '@/api/endpoints/staff';
import { queryKeys } from '@/api/queryKeys';
import { AppHeader } from '@/components/layout/AppHeader';
import { Avatar, Button, Card, EmptyState, Input, Screen, SegmentedControl, Text, type SegmentOption } from '@/components/ui';
import { useAuthStore } from '@/store/authStore';
import { toast } from '@/components/feedback/toastStore';

type RoleFilter = 'doctors' | 'receptionists';
const filters: SegmentOption<RoleFilter>[] = [{ label: 'Doctors', value: 'doctors' }, { label: 'Receptionists', value: 'receptionists' }];

export default function StaffScreen() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [role, setRole] = useState<RoleFilter>('doctors');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<StaffInput>({ name: '', email: '', password: '', designation: '' });
  const query = useQuery({
    queryKey: queryKeys.staff(role),
    queryFn: () => role === 'doctors' ? staffApi.doctors().then((r) => r.data.doctors ?? []) : staffApi.receptionists().then((r) => r.data.receptionists ?? []),
  });
  const register = useMutation({
    mutationFn: (input: StaffInput) => role === 'doctors' ? staffApi.registerDoctor(input) : staffApi.registerReceptionist(input),
    onSuccess: () => { toast.success('Staff member added'); setOpen(false); setForm({ name: '', email: '', password: '', designation: '' }); void qc.invalidateQueries({ queryKey: queryKeys.staff(role) }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Could not add staff member'),
  });
  const changeStatus = async (id: number, status: string) => {
    try {
      if (role === 'doctors') await staffApi.toggleDoctorStatus(id, status); else await staffApi.toggleReceptionistStatus(id, status);
      toast.success('Staff status updated');
      void qc.invalidateQueries({ queryKey: queryKeys.staff(role) });
    } catch { toast.error('Could not update staff status'); }
  };
  const remove = (id: number) => Alert.alert('Remove staff member?', 'This action cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: async () => {
      try { if (role === 'doctors') await staffApi.deleteDoctor(id); else await staffApi.deleteReceptionist(id); toast.success('Staff member removed'); void qc.invalidateQueries({ queryKey: queryKeys.staff(role) }); }
      catch { toast.error('Could not remove staff member'); }
    } },
  ]);
  const members = query.data ?? [];
  return (
    <Screen scroll padded onRefresh={query.refetch} refreshing={query.isFetching && !query.isLoading}>
      <AppHeader title="Doctors and staff" fallbackRoute="/(app)/manage" />
      <SegmentedControl options={filters} value={role} onChange={setRole} />
      <Button label="Add member" onPress={() => setOpen(true)} style={styles.add} />
      {query.isError ? <Text variant="caption">Could not load staff. Pull to refresh to try again.</Text> : members.length === 0 ? <EmptyState title="No staff found" description="Add clinic team members here." /> : (
        <View style={styles.list}>{members.map((member) => (
          <Card key={member.id} style={styles.row}>
            <Avatar name={member.name} uri={member.profile_picture} size={42} />
            <View style={styles.body}><Text variant="bodyStrong">{member.name}</Text><Text variant="caption">{member.email}</Text><Text variant="caption">{member.designation || member.status}</Text></View>
            {user?.role === 'admin' ? <View style={styles.actions}>
              <Button size="sm" fullWidth={false} variant="secondary" label={member.status === 'active' ? 'Disable' : 'Enable'} onPress={() => void changeStatus(member.id, member.status === 'active' ? 'inactive' : 'active')} />
              <Button size="sm" fullWidth={false} variant="ghost" label="Remove" onPress={() => remove(member.id)} />
            </View> : null}
          </Card>
        ))}</View>
      )}
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}><View style={styles.modal}>
          <Text variant="h3">Add {role === 'doctors' ? 'doctor' : 'receptionist'}</Text>
          <Input label="Name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
          <Input label="Email" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={(email) => setForm({ ...form, email })} />
          <Input label="Temporary password" secureTextEntry value={form.password} onChangeText={(password) => setForm({ ...form, password })} />
          <Input label="Designation (optional)" value={form.designation} onChangeText={(designation) => setForm({ ...form, designation })} />
          <Button label="Create account" loading={register.isPending} disabled={!form.name.trim() || !form.email.trim() || form.password.length < 8} onPress={() => register.mutate(form)} />
          <Button label="Cancel" variant="ghost" onPress={() => setOpen(false)} />
        </View></View>
      </Modal>
    </Screen>
  );
}
const styles = StyleSheet.create({ add: { marginVertical: 14 }, list: { gap: 10, marginTop: 14 }, row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, body: { flex: 1, gap: 3 }, actions: { alignItems: 'flex-end', gap: 4 }, backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,.45)' }, modal: { padding: 22, gap: 12, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: '#fff' } });
