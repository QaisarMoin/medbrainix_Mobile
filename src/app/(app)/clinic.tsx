import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { clinicApi, type ClinicUpdateInput } from '@/api/endpoints/clinic';
import { queryKeys } from '@/api/queryKeys';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, Card, ErrorState, Input, Screen, Select, Skeleton, Text, type SelectOption } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';

const templateOptions: SelectOption[] = [
  { label: 'Default (header and footer)', value: 'PrintPrescription' },
  { label: 'Header only', value: 'PrintPrescriptionNoFooter' },
  { label: 'Footer only', value: 'PrintPrescriptionNoHeader' },
  { label: 'Blank letterhead', value: 'PrintPrescriptionNoHeaderNoFooter' },
  { label: 'Large custom header', value: 'PrintPrescriptionOnlyBigHeader' },
  { label: 'Specialty sidebar layout', value: 'PrintPrescriptionSidebarLayout' },
  { label: 'Pre-printed pad with sidebar', value: 'PrintPrescriptionPreprintedSidebar' },
];
const fieldNames = ['name', 'email', 'phone', 'address', 'city', 'state', 'pincode', 'country', 'website', 'opening_time', 'closing_time', 'working_days', 'appointment_duration', 'consultation_fees', 'prescription_template', 'sidebar_heading', 'sidebar_points', 'primary_color', 'secondary_color', 'preprinted_sidebar_position', 'preprinted_header_height', 'preprinted_footer_height'] as const;
type ClinicForm = Record<(typeof fieldNames)[number], string>;
const toClinicForm = (clinic: Record<string, unknown>): ClinicForm => Object.fromEntries(fieldNames.map((field) => {
  const raw = clinic[field];
  if (field === 'sidebar_points') {
    if (Array.isArray(raw)) return [field, raw.join('\n')];
    if (typeof raw === 'string') { try { const parsed = JSON.parse(raw); return [field, Array.isArray(parsed) ? parsed.join('\n') : '']; } catch { return [field, '']; } }
  }
  const fallback = field === 'prescription_template' ? 'PrintPrescription' : field === 'preprinted_header_height' ? '56' : field === 'preprinted_footer_height' ? '30' : field === 'preprinted_sidebar_position' ? 'left' : '';
  return [field, String(raw ?? fallback)];
})) as ClinicForm;

export default function ClinicProfileScreen() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: queryKeys.clinic, queryFn: () => clinicApi.get().then((r) => r.data) });
  const [form, setForm] = useState<ClinicForm>(toClinicForm({}));
  // Hydrate the editable form when the server profile arrives.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate form fields from the fetched clinic record.
    if (query.data) setForm(toClinicForm(query.data as Record<string, unknown>));
  }, [query.data]);
  const save = useMutation({
    mutationFn: () => clinicApi.update({ ...form, sidebar_points: JSON.stringify(form.sidebar_points.split('\n').map((point) => point.trim()).filter(Boolean)) }),
    onSuccess: () => { toast.success('Clinic profile saved'); void qc.invalidateQueries({ queryKey: queryKeys.clinic }); void qc.invalidateQueries({ queryKey: queryKeys.me }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Could not save clinic profile'),
  });
  const uploadBranding = useMutation({
    mutationFn: (input: ClinicUpdateInput) => clinicApi.update(input),
    onSuccess: () => { toast.success('Clinic branding updated'); void qc.invalidateQueries({ queryKey: queryKeys.clinic }); void qc.invalidateQueries({ queryKey: queryKeys.me }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Could not upload clinic branding'),
  });
  const chooseBranding = async (field: 'logo' | 'header_image' | 'footer_image' | 'watermark_image') => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.85 });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const file = { uri: asset.uri, name: asset.fileName || `${field}.jpg`, type: asset.mimeType || 'image/jpeg' };
      uploadBranding.mutate({ [field]: file } as ClinicUpdateInput);
    } catch {
      toast.error('Could not open the photo library');
    }
  };
  return (
    <Screen scroll keyboard padded onRefresh={query.refetch} refreshing={query.isFetching && !query.isLoading}>
      <AppHeader title="Clinic profile" fallbackRoute="/(app)/manage" />
      {query.isLoading ? <Skeleton height={280} radius={18} /> : query.error ? <ErrorState message="Could not load clinic profile." onRetry={query.refetch} /> : (
        <View style={styles.form}>
          <Text variant="body">Clinic details, hours and prescription layout used across patient workflows.</Text>
          <Card style={styles.card}>
            <Input label="Clinic name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
            <Input label="Email" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={(email) => setForm({ ...form, email })} />
            <Input label="Phone" keyboardType="phone-pad" value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} />
            <Input label="Address" multiline value={form.address} onChangeText={(address) => setForm({ ...form, address })} />
            <View style={styles.fieldsRow}><Input label="City" value={form.city} onChangeText={(city) => setForm({ ...form, city })} containerStyle={styles.half} /><Input label="State" value={form.state} onChangeText={(state) => setForm({ ...form, state })} containerStyle={styles.half} /></View>
            <View style={styles.fieldsRow}><Input label="PIN code" keyboardType="number-pad" value={form.pincode} onChangeText={(pincode) => setForm({ ...form, pincode })} containerStyle={styles.half} /><Input label="Country" value={form.country} onChangeText={(country) => setForm({ ...form, country })} containerStyle={styles.half} /></View>
            <Input label="Website" keyboardType="url" autoCapitalize="none" value={form.website} onChangeText={(website) => setForm({ ...form, website })} />
            <View style={styles.fieldsRow}><Input label="Opening time" value={form.opening_time} onChangeText={(opening_time) => setForm({ ...form, opening_time })} placeholder="09:00" containerStyle={styles.half} /><Input label="Closing time" value={form.closing_time} onChangeText={(closing_time) => setForm({ ...form, closing_time })} placeholder="18:00" containerStyle={styles.half} /></View>
            <Input label="Working days (comma separated)" value={form.working_days} onChangeText={(working_days) => setForm({ ...form, working_days })} placeholder="Monday, Tuesday, Wednesday" />
            <View style={styles.fieldsRow}><Input label="Appointment duration (minutes)" keyboardType="number-pad" value={form.appointment_duration} onChangeText={(appointment_duration) => setForm({ ...form, appointment_duration })} containerStyle={styles.half} /><Input label="Consultation fee (₹)" keyboardType="decimal-pad" value={form.consultation_fees} onChangeText={(consultation_fees) => setForm({ ...form, consultation_fees })} containerStyle={styles.half} /></View>
          </Card>
          <Card style={styles.brandCard}>
            <Text variant="h3">Prescription layout</Text>
            <Select label="Template" value={form.prescription_template} options={templateOptions} onChange={(prescription_template) => setForm({ ...form, prescription_template })} />
            <View style={styles.fieldsRow}><Input label="Primary color" value={form.primary_color} onChangeText={(primary_color) => setForm({ ...form, primary_color })} placeholder="#2b6cb0" containerStyle={styles.half} /><Input label="Secondary color" value={form.secondary_color} onChangeText={(secondary_color) => setForm({ ...form, secondary_color })} placeholder="#2d3748" containerStyle={styles.half} /></View>
            {form.prescription_template === 'PrintPrescriptionSidebarLayout' ? <><Input label="Sidebar heading" value={form.sidebar_heading} onChangeText={(sidebar_heading) => setForm({ ...form, sidebar_heading })} /><Input label="Sidebar specialties (one per line)" multiline value={form.sidebar_points} onChangeText={(sidebar_points) => setForm({ ...form, sidebar_points })} /></> : null}
            {form.prescription_template === 'PrintPrescriptionPreprintedSidebar' ? <><Select label="Printed sidebar position" value={form.preprinted_sidebar_position} options={[{ label: 'Left', value: 'left' }, { label: 'Right', value: 'right' }]} onChange={(preprinted_sidebar_position) => setForm({ ...form, preprinted_sidebar_position })} /><View style={styles.fieldsRow}><Input label="Blank header space (mm)" keyboardType="numeric" value={form.preprinted_header_height} onChangeText={(preprinted_header_height) => setForm({ ...form, preprinted_header_height })} containerStyle={styles.half} /><Input label="Blank footer space (mm)" keyboardType="numeric" value={form.preprinted_footer_height} onChangeText={(preprinted_footer_height) => setForm({ ...form, preprinted_footer_height })} containerStyle={styles.half} /></View></> : null}
          </Card>
          <Card style={styles.brandCard}>
            <Text variant="h3">Prescription branding</Text>
            <Text variant="caption">These images appear on generated prescription PDFs.</Text>
            {([
              ['logo', 'Clinic logo', query.data?.logo_url],
              ['header_image', 'Prescription header', query.data?.header_image_url],
              ['footer_image', 'Prescription footer', query.data?.footer_image_url],
              ['watermark_image', 'Prescription watermark', query.data?.watermark_image_url],
            ] as const).map(([field, label, imageUrl]) => (
              <View key={field} style={styles.brandRow}>
                <View style={styles.preview}>{imageUrl ? <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="contain" /> : <Text variant="caption">No image</Text>}</View>
                <View style={styles.brandInfo}><Text variant="bodyStrong">{label}</Text><Button size="sm" label={imageUrl ? 'Replace image' : 'Upload image'} variant="secondary" loading={uploadBranding.isPending} disabled={uploadBranding.isPending} onPress={() => void chooseBranding(field)} /></View>
              </View>
            ))}
          </Card>
          <Button label="Save clinic details" loading={save.isPending} disabled={!form.name.trim()} onPress={() => save.mutate()} />
        </View>
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({ form: { gap: 16 }, card: { gap: 12 }, brandCard: { gap: 14 }, fieldsRow: { flexDirection: 'row', gap: 10 }, half: { flex: 1 }, brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 }, preview: { width: 88, height: 64, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, borderColor: '#cbd5e1', backgroundColor: '#f8fafc', overflow: 'hidden' }, image: { width: '100%', height: '100%' }, brandInfo: { flex: 1, gap: 8 } });
