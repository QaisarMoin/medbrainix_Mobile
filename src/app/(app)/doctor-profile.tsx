import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Image, StyleSheet } from 'react-native';
import { doctorProfileApi } from '@/api/endpoints/doctorProfile';
import { queryKeys } from '@/api/queryKeys';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, Card, Input, Screen, Skeleton, Text } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';
import { useAuthStore } from '@/store/authStore';
export default function DoctorProfileScreen() {
  const qc = useQueryClient(); const profile = useQuery({ queryKey: queryKeys.doctorProfile, queryFn: () => doctorProfileApi.get().then((r) => r.data) });
  const setUser = useAuthStore((state) => state.setUser); const currentUser = useAuthStore((state) => state.user);
  const [name, setName] = useState(''); const [designation, setDesignation] = useState(''); const [degrees, setDegrees] = useState(''); const [signature, setSignature] = useState<{ uri: string; name: string; type: string } | undefined>();
  // Hydrate editable fields after the profile request resolves.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (profile.data) { setName(profile.data.name || ''); setDesignation(profile.data.designation || ''); setDegrees(Array.isArray(profile.data.degrees) ? profile.data.degrees.join(', ') : profile.data.degrees || ''); } }, [profile.data]);
  const save = useMutation({ mutationFn: () => doctorProfileApi.update({ name, designation, degrees: degrees.split(',').map((x) => x.trim()).filter(Boolean), signature }), onSuccess: (res) => { toast.success('Profile saved'); setSignature(undefined); if (currentUser && res.data.name) setUser({ ...currentUser, name: res.data.name }); void qc.invalidateQueries({ queryKey: queryKeys.doctorProfile }); void qc.invalidateQueries({ queryKey: queryKeys.me }); }, onError: (e) => toast.error(e instanceof Error ? e.message : 'Could not save profile') });
  const pickSignature = async () => { try { const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.9 }); if (result.canceled) return; const asset = result.assets[0]; setSignature({ uri: asset.uri, name: asset.fileName || 'signature.jpg', type: asset.mimeType || 'image/jpeg' }); } catch { toast.error('Could not open the photo library'); } };
  if (profile.isLoading) return <Screen padded><AppHeader title="Profile" fallbackRoute="/(app)/manage" /><Skeleton height={220} radius={16} /></Screen>;
  return <Screen scroll keyboard padded onRefresh={profile.refetch} refreshing={profile.isFetching}><AppHeader title="Profile" fallbackRoute="/(app)/manage" /><Text variant="body">Update your account name, medical credentials, and prescription signature.</Text><Card style={styles.card}><Input label="Name" value={name} onChangeText={setName} required /><Text variant="caption">{profile.data?.email}</Text><Input label="Designation" value={designation} onChangeText={setDesignation} placeholder="Consultant physician" /><Input label="Degrees" value={degrees} onChangeText={setDegrees} placeholder="MBBS, MD" /><Button label="Choose signature image" variant="secondary" onPress={pickSignature} />{signature ? <Image source={{ uri: signature.uri }} style={styles.signature} resizeMode="contain" /> : profile.data?.signature ? <Text variant="caption">A signature image is saved.</Text> : null}<Button label="Save profile" loading={save.isPending} disabled={!name.trim()} onPress={() => save.mutate()} /></Card></Screen>;
}
const styles = StyleSheet.create({ card: { gap: 14, marginTop: 16 }, signature: { width: '100%', height: 80, backgroundColor: '#f8fafc' } });
