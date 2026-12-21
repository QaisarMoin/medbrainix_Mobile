import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';

import { patientApi } from '@/api/endpoints/patients';
import { staffApi } from '@/api/endpoints/staff';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, Input, Screen, Select, Text, type SelectOption } from '@/components/ui';
import { showToast } from '@/components/feedback/toastStore';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/authStore';
import { settingsApi } from '@/api/endpoints/settings';

type PastMedicine = { name: string; dosage: string; timing: string; foodRelation: string; duration: string; instructions: string };
type PastTest = { name: string; category: string; urgency: string; instructions: string };

const genders: SelectOption[] = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
];

const toDateString = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export default function PastVisitScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const doctors = useQuery({ queryKey: ['staff', 'doctors'], queryFn: () => staffApi.doctors().then((response) => response.data.doctors ?? []), enabled: user?.role !== 'doctor' });
  const clinicTypes = useQuery({ queryKey: ['clinic-types'], queryFn: () => settingsApi.clinicTypes().then((response) => response.data) });
  const selectedClinicTypes = useQuery({ queryKey: ['clinic-selected-types'], queryFn: () => settingsApi.selectedClinicTypes().then((response) => response.data) });
  const [medicines, setMedicines] = useState<PastMedicine[]>([{ name: '', dosage: '1 tab', timing: 'morning, night', foodRelation: 'After Food', duration: 'Ongoing', instructions: '' }]);
  const [tests, setTests] = useState<PastTest[]>([{ name: '', category: 'General', urgency: 'routine', instructions: '' }]);
  const [birthHistory, setBirthHistory] = useState({ term_status: '', birth_weight: '', cried_after_birth: '', nicu_stay: '', vent_support: '', vent_days: '', neonatal_seizures: '', hypoglycemia: '', other: '' });
  const [reports, setReports] = useState<Array<{ uri: string; name: string; type: string }>>([]);
  const [form, setForm] = useState({
    name: '', date_of_birth: '', gender: '', phone: '', email: '', address: '',
    doctor_id: user?.role === 'doctor' ? String(user.id) : '',
    visit_date: toDateString(new Date()), chief_complaint: '', diagnosis: '',
    history: '', allergies: '', doctor_notes: '', bp: '', temperature: '',
    pulse_rate: '', weight: '', height: '', spo2: '', sugar: '', head_circumference_cm: '',
    milestones: '', examination: '', patient_clinic_type: '',
  });
  const [dobDate, setDobDate] = useState(new Date(2000, 0, 1));
  const [visitDate, setVisitDate] = useState(new Date());
  const [datePicker, setDatePicker] = useState<'dob' | 'visit' | null>(null);
  const update = (field: keyof typeof form, value: string) => setForm((current) => ({ ...current, [field]: value }));
  const pickReportImages = async () => { try { const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: Math.max(1, 10 - reports.length), quality: 0.9 }); if (result.canceled) return; const chosen = result.assets.map((asset, index) => ({ uri: asset.uri, name: asset.fileName || `past-visit-report-${reports.length + index + 1}.jpg`, type: asset.mimeType || 'image/jpeg' })); setReports((items) => [...items, ...chosen].slice(0, 10)); } catch { showToast({ message: 'Could not open the photo library', type: 'error' }); } };
  const pickReportPdfs = async () => { try { const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', multiple: true, copyToCacheDirectory: true }); if (result.canceled) return; const chosen = result.assets.map((asset) => ({ uri: asset.uri, name: asset.name, type: asset.mimeType || 'application/pdf' })); setReports((items) => [...items, ...chosen].slice(0, 10)); } catch { showToast({ message: 'Could not open the document picker', type: 'error' }); } };
  const updateMedicine = (index: number, key: keyof PastMedicine, value: string) => setMedicines((items) => items.map((item, i) => i === index ? { ...item, [key]: value } : item));
  const updateTest = (index: number, key: keyof PastTest, value: string) => setTests((items) => items.map((item, i) => i === index ? { ...item, [key]: value } : item));
  const selectedTypes = (clinicTypes.data || []).filter((type) => (selectedClinicTypes.data || []).includes(type.id));
  const isPediatric = /pediatric|neonato/i.test(form.patient_clinic_type);

  const save = useMutation({
    mutationFn: async () => {
      const response = await patientApi.create({
      name: form.name.trim(),
      date_of_birth: form.date_of_birth,
      gender: form.gender,
      phone: form.phone || undefined,
      email: form.email || undefined,
      address: form.address || undefined,
      doctor_id: form.doctor_id || undefined,
      clinic_id: user?.clinic_id,
      status: 'historical',
      visit_type: 'revisit',
      previous_visit_date: form.visit_date,
      appointment_date: form.visit_date,
      isLiveVisit: false,
      chief_complaint: form.chief_complaint || undefined,
      diagnosis: form.diagnosis || undefined,
      history: form.history || undefined,
      allergies: form.allergies || undefined,
      doctor_notes: form.doctor_notes || undefined,
      diagnosis_provisional: form.diagnosis || undefined,
      diagnosis_notes: form.doctor_notes || undefined,
      patient_clinic_type: form.patient_clinic_type || undefined,
      milestones: form.milestones || undefined,
      development_history: form.milestones || undefined,
      examination: form.examination || undefined,
      medications: medicines.filter((item) => item.name.trim()).map((item, index) => ({ id: index + 1, name: item.name.trim(), dosage: item.dosage || '1 tab', timing: item.timing.split(',').map((value) => value.trim().toLowerCase()).filter(Boolean), foodRelation: item.foodRelation || 'afterFood', duration: item.duration || 'Ongoing', instructions: item.instructions, status: 'ACTIVE', display_order: index + 1 })),
      tests_recommended: tests.filter((item) => item.name.trim()).map((item, index) => ({ id: index + 1, name: item.name.trim(), category: item.category, urgency: item.urgency, instructions: item.instructions, status: 'ACTIVE', display_order: index + 1 })),
      medications_history: medicines.filter((item) => item.name.trim()).map((item) => [item.name.trim(), item.dosage, item.timing, item.foodRelation, item.duration, item.instructions].filter(Boolean).join(' · ')).join('\n') || undefined,
      birth_history: Object.values(birthHistory).some(Boolean) ? { ...birthHistory, developmental_milestones: form.milestones, examination: form.examination } : undefined,
      bp: form.bp || undefined,
      temperature: form.temperature || undefined,
      pulse_rate: form.pulse_rate || undefined,
      weight: form.weight || undefined,
      height: form.height || undefined,
      spo2: form.spo2 || undefined,
      sugar: form.sugar || undefined,
      head_circumference_cm: form.head_circumference_cm || undefined,
      });
      let reportUploadFailed = false;
      if (reports.length && response.data?.id) { try { await patientApi.uploadReports(response.data.id, reports); } catch { reportUploadFailed = true; } }
      return { ...response, reportUploadFailed };
    },
    onSuccess: (response) => {
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
      void queryClient.invalidateQueries({ queryKey: ['patients-admin'] });
      showToast({ message: response.reportUploadFailed ? 'Past visit saved, but report upload failed.' : 'Past visit saved to patient records', type: response.reportUploadFailed ? 'error' : 'success' });
      const id = response.data?.id;
      if (id) router.replace((`/(app)/patients/${id}`) as never);
      else router.replace('/(app)/patients' as never);
    },
    onError: (error) => showToast({ message: error instanceof Error ? error.message : 'Could not save past visit', type: 'error' }),
  });

  const setPickedDate = (event: DateTimePickerEvent, value?: Date) => {
    if (Platform.OS !== 'ios') setDatePicker(null);
    if (event.type !== 'set' || !value) return;
    if (datePicker === 'dob') {
      setDobDate(value);
      update('date_of_birth', toDateString(value));
    } else if (datePicker === 'visit') {
      setVisitDate(value);
      update('visit_date', toDateString(value));
    }
  };

  const submit = () => {
    if (form.name.trim().length < 2 || !form.date_of_birth || !form.gender || !form.visit_date || !form.chief_complaint.trim()) {
      showToast({ message: 'Enter patient name, date of birth, gender, visit date, and last visit complaint.', type: 'error' });
      return;
    }
    Keyboard.dismiss();
    save.mutate();
  };

  const field = (key: keyof typeof form, label: string, options: { numeric?: boolean; multiline?: boolean; half?: boolean } = {}) => (
    <Input
      label={label}
      value={form[key]}
      onChangeText={(value) => update(key, value)}
      keyboardType={options.numeric ? 'decimal-pad' : 'default'}
      multiline={options.multiline}
      containerStyle={options.half ? styles.half : undefined}
    />
  );

  const fieldForItem = (value: string, label: string, onChangeText: (value: string) => void) => (
    <View style={styles.half}><Input label={label} value={value} onChangeText={onChangeText} /></View>
  );

  return (
    <Screen scroll keyboard padded>
      <AppHeader title="Register a past visit" fallbackRoute="/(app)/manage" />
      <Text variant="body" color={colors.textMuted} style={styles.intro}>
        Add a historical patient visit without placing the patient in today’s queue.
      </Text>
      <View style={styles.form}>
        {field('name', 'Patient name')}
        <View style={styles.row}>
          <View style={styles.half}>
            <Text variant="label">Date of birth</Text>
            <Button label={form.date_of_birth || 'Choose date'} variant="secondary" onPress={() => setDatePicker('dob')} />
          </View>
          <Select label="Gender" options={genders} value={form.gender} onChange={(value) => update('gender', value)} containerStyle={styles.half} />
        </View>
        <View style={styles.row}>
          {field('phone', 'Phone', { numeric: true, half: true })}
          {field('email', 'Email', { half: true })}
        </View>
        {field('address', 'Address', { multiline: true })}
        {user?.role === 'doctor' ? <Text variant="caption" color={colors.textMuted}>Assigned to {user.name}</Text> : doctors.data?.length ? <Select label="Assign doctor" options={doctors.data.map((doctor) => ({ label: doctor.name, value: String(doctor.id) }))} value={form.doctor_id} onChange={(value) => update('doctor_id', value)} /> : null}
        {selectedTypes.length ? <Select label="Patient specialty" options={selectedTypes.map((type) => ({ label: type.subtype_label || type.name, value: type.subtype_key || String(type.id) }))} value={form.patient_clinic_type} onChange={(value) => update('patient_clinic_type', value)} /> : null}
        <Text variant="eyebrow" color={colors.primaryText} style={styles.section}>Previous visit</Text>
        <View style={styles.dateField}>
          <Text variant="label">Visit date</Text>
          <Button label={form.visit_date} variant="secondary" onPress={() => setDatePicker('visit')} />
        </View>
        {field('chief_complaint', 'Chief complaint', { multiline: true })}
        {field('diagnosis', 'Diagnosis', { multiline: true })}
        {field('history', 'Medical history', { multiline: true })}
        {field('allergies', 'Allergies')}
        {field('doctor_notes', 'Doctor notes', { multiline: true })}
        <Text variant="eyebrow" color={colors.primaryText} style={styles.section}>Medicines from this visit</Text>
        {medicines.map((medicine, index) => <View key={`medicine-${index}`} style={styles.clinicalCard}>
          <View style={styles.row}>{fieldForItem(medicine.name, 'Medicine name', (value) => updateMedicine(index, 'name', value))}{fieldForItem(medicine.dosage, 'Dose', (value) => updateMedicine(index, 'dosage', value))}</View>
          <View style={styles.row}>{fieldForItem(medicine.timing, 'Timing (comma separated)', (value) => updateMedicine(index, 'timing', value))}{fieldForItem(medicine.foodRelation, 'Food relation', (value) => updateMedicine(index, 'foodRelation', value))}</View>
          <View style={styles.row}>{fieldForItem(medicine.duration, 'Duration', (value) => updateMedicine(index, 'duration', value))}{fieldForItem(medicine.instructions, 'Instructions', (value) => updateMedicine(index, 'instructions', value))}</View>
          {medicines.length > 1 ? <Button size="sm" fullWidth={false} variant="ghost" label="Remove medicine" onPress={() => setMedicines((items) => items.filter((_, i) => i !== index))} /> : null}
        </View>)}
        <Button label="Add medicine" variant="secondary" onPress={() => setMedicines((items) => [...items, { name: '', dosage: '', timing: '', foodRelation: '', duration: '', instructions: '' }])} />
        <Text variant="eyebrow" color={colors.primaryText} style={styles.section}>Tests from this visit</Text>
        {tests.map((test, index) => <View key={`test-${index}`} style={styles.clinicalCard}>
          <View style={styles.row}>{fieldForItem(test.name, 'Test name', (value) => updateTest(index, 'name', value))}{fieldForItem(test.category, 'Category', (value) => updateTest(index, 'category', value))}</View>
          <View style={styles.row}>{fieldForItem(test.urgency, 'Urgency', (value) => updateTest(index, 'urgency', value))}{fieldForItem(test.instructions, 'Instructions', (value) => updateTest(index, 'instructions', value))}</View>
          {tests.length > 1 ? <Button size="sm" fullWidth={false} variant="ghost" label="Remove test" onPress={() => setTests((items) => items.filter((_, i) => i !== index))} /> : null}
        </View>)}
        <Button label="Add test" variant="secondary" onPress={() => setTests((items) => [...items, { name: '', category: 'General', urgency: 'routine', instructions: '' }])} />
        {isPediatric ? <>
          <Text variant="eyebrow" color={colors.primaryText} style={styles.section}>Birth and development history</Text>
          {Object.entries(birthHistory).map(([key, value]) => <Input key={key} label={key.replaceAll('_', ' ')} value={value} onChangeText={(next) => setBirthHistory((current) => ({ ...current, [key]: next }))} />)}
          {field('milestones', 'Developmental milestones', { multiline: true })}
          {field('examination', 'Examination', { multiline: true })}
        </> : null}
        <Text variant="eyebrow" color={colors.primaryText} style={styles.section}>Previous reports</Text>
        <View style={styles.row}><Button label="Add photos" variant="secondary" onPress={pickReportImages} /><Button label="Add PDFs" variant="secondary" onPress={pickReportPdfs} /></View>
        {reports.map((report, index) => <View key={`${report.uri}-${index}`} style={styles.reportRow}><Text variant="caption" style={styles.reportName}>{report.name}</Text><Button size="sm" fullWidth={false} variant="ghost" label="Remove" onPress={() => setReports((items) => items.filter((_, i) => i !== index))} /></View>)}
        <Text variant="eyebrow" color={colors.primaryText} style={styles.section}>Vitals</Text>
        <View style={styles.row}>
          {field('bp', 'Blood pressure', { half: true })}
          {field('pulse_rate', 'Pulse', { numeric: true, half: true })}
        </View>
        <View style={styles.row}>
          {field('temperature', 'Temperature', { numeric: true, half: true })}
          {field('spo2', 'SpO₂', { numeric: true, half: true })}
        </View>
        <View style={styles.row}>
          {field('weight', 'Weight (kg)', { numeric: true, half: true })}
          {field('height', 'Height (cm)', { numeric: true, half: true })}
        </View>
        <View style={styles.row}>
          {field('sugar', 'Blood sugar', { numeric: true, half: true })}
          {isPediatric ? field('head_circumference_cm', 'Head circumference (cm)', { numeric: true, half: true }) : <View style={styles.half} />}
        </View>
        {datePicker ? <DateTimePicker value={datePicker === 'dob' ? dobDate : visitDate} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} maximumDate={new Date()} onChange={setPickedDate} /> : null}
        {datePicker && Platform.OS === 'ios' ? <Button size="sm" label="Done" variant="ghost" onPress={() => setDatePicker(null)} /> : null}
        <Button label="Save historical visit" loading={save.isPending} onPress={submit} size="lg" style={styles.submit} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { marginBottom: 18 },
  form: { gap: 14, paddingBottom: 40 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1, gap: 8 },
  dateField: { gap: 8 },
  section: { marginTop: 8 },
  clinicalCard: { gap: 10, padding: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: '#cbd5e1', borderRadius: 14 },
  reportRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reportName: { flex: 1 },
  submit: { marginTop: 8 },
});
