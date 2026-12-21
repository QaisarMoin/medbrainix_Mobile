import { zodResolver } from '@hookform/resolvers/zod';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { createElement, useState } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { StyleSheet, View, Keyboard, Platform, Pressable } from 'react-native';

import { patientApi } from '@/api/endpoints/patients';
import { staffApi } from '@/api/endpoints/staff';
import { settingsApi } from '@/api/endpoints/settings';
import { queryKeys } from '@/api/queryKeys';
import { AppHeader } from '@/components/layout/AppHeader';
import { VoiceField } from '@/components/voice/VoiceField';
import { Button, Input, Screen, SearchBar, Select, Text, type SelectOption } from '@/components/ui';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/authStore';
import { showToast } from '@/components/feedback/toastStore';
import { patientIntakeSchema, type PatientIntakeValues } from '@/utils/validation';
import { parsePatientDictation } from '@/features/voice/parse/patientFields';
import type { Patient, PatientReport } from '@/types/models';

const genderOptions: SelectOption[] = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
];

const visitTypeOptions: SelectOption[] = [
  { label: 'New visit', value: 'new' },
  { label: 'Revisit', value: 'revisit' },
];

const formatDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const WebDateInput = ({ value, onChange, min, max }: { value: string; onChange: (value: string) => void; min?: string; max?: string }) =>
  createElement('input', {
    type: 'date',
    value,
    min,
    max,
    onChange: (event) => onChange(event.currentTarget.value),
    style: {
      width: '100%', boxSizing: 'border-box', minHeight: 48, padding: '12px 14px',
      borderRadius: 12, border: '1px solid #64748b55', background: 'transparent',
      color: 'inherit', font: 'inherit',
    },
  });

export default function NewPatientScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const clinicId = user?.clinic_id;

  const [showDobPicker, setShowDobPicker] = useState(false);
  const [showAppointmentPicker, setShowAppointmentPicker] = useState(false);
  const [dobPickerValue, setDobPickerValue] = useState(new Date(2000, 0, 1));
  const [appointmentDate, setAppointmentDate] = useState(new Date());
  const [headCircumference, setHeadCircumference] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [birthHistory, setBirthHistory] = useState({
    term_status: '', birth_weight: '', cried_after_birth: '', nicu_stay: '',
    vent_support: '', vent_days: '', neonatal_seizures: '', hypoglycemia: '', other: '',
  });
  const [selectedPatientCode, setSelectedPatientCode] = useState('');
  const [activePatientId, setActivePatientId] = useState<number | null>(null);
  const [dictation, setDictation] = useState('');
  const [voiceLanguage, setVoiceLanguage] = useState('hi-IN');
  const [voiceFilledFields, setVoiceFilledFields] = useState<string[]>([]);
  const [reports, setReports] = useState<{ uri: string; name: string; type: string }[]>([]);
  const [existingReports, setExistingReports] = useState<PatientReport[]>([]);
  const [loadingMatchedContext, setLoadingMatchedContext] = useState(false);
  const [matchedContextFailed, setMatchedContextFailed] = useState(false);
  const [recentSearch, setRecentSearch] = useState('');

  const clinicTypes = useQuery({ queryKey: ['clinic-types'], queryFn: () => settingsApi.clinicTypes().then((response) => response.data) });
  const selectedClinicTypes = useQuery({ queryKey: ['clinic-selected-types'], queryFn: () => settingsApi.selectedClinicTypes().then((response) => response.data) });
  const isPediatricClinic = (clinicTypes.data ?? [])
    .filter((type) => (selectedClinicTypes.data ?? []).includes(type.id))
    .some((type) => /pediatric|neonato/i.test(`${type.name} ${type.subtype_key ?? ''} ${type.category_key ?? ''}`));

  const { data: doctors, isError: doctorsError, isLoading: doctorsLoading, refetch: refetchDoctors } = useQuery({
    queryKey: queryKeys.staff('doctors'),
    queryFn: () => staffApi.doctors().then((res) => res.data.doctors ?? []),
    enabled: user?.role !== 'doctor',
  });
  const recentPatients = useQuery({
    queryKey: ['reception-recent-patients', user?.role, clinicId],
    queryFn: () => (user?.role === 'admin' ? patientApi.getAllAdmin({ page: 1, limit: 10, status: 'all' }) : patientApi.getAll({ page: 1, limit: 10, status: 'all' })).then((response) => response.data.patients ?? []),
    enabled: Boolean(user),
  });
  const visibleRecentPatients = (recentPatients.data ?? []).filter((patient) => {
    const needle = recentSearch.trim().toLowerCase();
    return !needle || `${patient.name} ${patient.phone ?? ''} ${patient.patient_code ?? ''}`.toLowerCase().includes(needle);
  });

  const doctorOptions: SelectOption[] = user?.role === 'doctor'
    ? [{ label: user.name, value: String(user.id) }]
    : (doctors ?? []).map((d) => ({ label: d.name, value: String(d.id) }));

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<PatientIntakeValues>({
    resolver: zodResolver(patientIntakeSchema),
    defaultValues: {
      name: '',
      date_of_birth: '',
      gender: undefined as unknown as 'male',
      phone: '',
      email: '',
      address: '',
      chief_complaint: '',
      doctor_id: user?.role === 'doctor' ? String(user.id) : '',
      visit_type: 'new',
      consultation_fees: '',
      bp: '',
      temperature: '',
      sugar: '',
      weight: '',
      spo2: '',
      pulse_rate: '',
      consent_given: false,
    },
  });

  const phoneValue = useWatch({ control, name: 'phone' });
  const nameValue = useWatch({ control, name: 'name' });
  const dobValue = useWatch({ control, name: 'date_of_birth' });
  const normalizedPhone = (phoneValue || '').replace(/\D/g, '').slice(0, 10);
  const trimmedName = (nameValue || '').trim();
  const match = useQuery({
    queryKey: ['patient-match', normalizedPhone, trimmedName, dobValue],
    queryFn: () => patientApi.match({ phone: normalizedPhone, name: trimmedName, date_of_birth: dobValue }),
    enabled: normalizedPhone.length === 10 && trimmedName.length >= 2 && Boolean(dobValue),
    staleTime: 15_000,
    retry: false,
  });
  const exactMatch = match.data?.data.exactMatch;

  const createMutation = useMutation({
    mutationFn: async (values: PatientIntakeValues) => {
      const patientInput = {
        name: values.name,
        date_of_birth: values.date_of_birth,
        gender: values.gender,
        phone: values.phone,
        email: values.email || undefined,
        address: values.address || undefined,
        chief_complaint: values.chief_complaint || undefined,
        doctor_id: values.doctor_id,
        clinic_id: clinicId,
        visit_type: values.visit_type,
        consultation_fees: values.consultation_fees || undefined,
        bp: values.bp || undefined,
        temperature: values.temperature || undefined,
        sugar: values.sugar || undefined,
        weight: values.weight || undefined,
        spo2: values.spo2 || undefined,
        pulse_rate: values.pulse_rate || undefined,
        appointment_date: formatDate(appointmentDate),
        isLiveVisit: true,
        consent_given: consentGiven,
        head_circumference_cm: headCircumference || undefined,
        birth_history: Object.values(birthHistory).some(Boolean) ? birthHistory : undefined,
        ...(selectedPatientCode ? { patient_code: selectedPatientCode, visit_type: 'revisit' as const } : {}),
      };
      const result = activePatientId
        ? await patientApi.update(activePatientId, patientInput).then((response) => ({
          ...response,
          data: { ...response.data, id: response.data?.id ?? activePatientId },
        }))
        : await patientApi.create(patientInput);
      // The current server validator drops pulse_rate on /patient/create. Save all
      // supplied vitals through its dedicated endpoint so pulse is retained too.
      const hasVitals = Boolean(values.bp || values.temperature || values.sugar || values.weight || values.spo2 || values.pulse_rate);
      let vitalsSaveFailed = false;
      if (hasVitals && result.data?.id) {
        try {
          await patientApi.updateVitals(result.data.id, {
            bp: values.bp || '', temperature: values.temperature || '', sugar: values.sugar || '',
            weight: values.weight || '', spo2: values.spo2 || '', pulse_rate: values.pulse_rate || '',
          });
        } catch {
          vitalsSaveFailed = true;
        }
      }
      let reportsSaveFailed = false;
      if (reports.length && result.data?.id) {
        try {
          const uploaded = await patientApi.uploadReports(result.data.id, reports);
          const currentReports = activePatientId
            ? ((await patientApi.getById(activePatientId)).data.reports ?? [])
            : existingReports;
          await patientApi.update(result.data.id, { reports: [...currentReports, ...(uploaded.data?.reports ?? [])] });
        }
        catch { reportsSaveFailed = true; }
      }
      return { ...result, vitalsSaveFailed, reportsSaveFailed };
    },
    onSuccess: (res) => {
      const followUpIssues = [
        res.vitalsSaveFailed ? 'vitals could not be attached' : '',
        res.reportsSaveFailed ? 'reports could not be uploaded' : '',
      ].filter(Boolean);
      showToast({
        message: followUpIssues.length
          ? `Patient saved, but ${followUpIssues.join(' and ')}. You can add them from the patient record.`
          : activePatientId ? 'Active patient updated' : selectedPatientCode ? 'Revisit registered successfully' : 'Patient registered successfully',
        type: followUpIssues.length ? 'error' : 'success',
      });
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
      void queryClient.invalidateQueries({ queryKey: ['patients-admin'] });
      void queryClient.invalidateQueries({ queryKey: ['queue'] });
      void queryClient.invalidateQueries({ queryKey: ['queue-today'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['patient-match'] });
      setReports([]);
      setExistingReports([]);
      const savedId = res.data?.id ?? activePatientId;
      if (!savedId) {
        showToast({ message: 'Patient was saved, but the server did not return a patient ID. Refresh the patient list to find the record.', type: 'error' });
        router.replace('/(app)/patients' as never);
        return;
      }
      router.replace((`/(app)/patients/${savedId}`) as never);
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Failed to register patient';
      showToast({ message, type: 'error' });
    },
  });

  const onSubmit = (values: PatientIntakeValues) => {
    Keyboard.dismiss();
    if (loadingMatchedContext || (selectedPatientCode && matchedContextFailed)) {
      showToast({ message: 'Load the existing patient record successfully before registering this revisit.', type: 'error' });
      return;
    }
    if (exactMatch && !activePatientId && !selectedPatientCode) {
      showToast({ message: exactMatch.isTodayActive ? 'This patient is already active today. Open the active patient to update it.' : 'An existing patient matches these details. Choose the revisit action to continue.', type: 'error' });
      return;
    }
    if (normalizedPhone.length === 10 && trimmedName.length >= 2 && dobValue && (match.isFetching || match.isError || !match.isFetched)) {
      showToast({ message: match.isError ? 'Could not verify existing patient records. Retry the check before saving.' : 'Please wait for the patient verification to finish.', type: 'error' });
      if (match.isError) void match.refetch();
      return;
    }
    createMutation.mutate(values);
  };

  const clearLoadedPatient = () => {
    if (!selectedPatientCode && !activePatientId) return;
    setSelectedPatientCode('');
    setActivePatientId(null);
    setExistingReports([]);
    setMatchedContextFailed(false);
    setValue('visit_type', 'new');
  };

  const applyDictation = () => {
    const parsed = parsePatientDictation(dictation, (doctors ?? []).map((doctor) => ({ id: doctor.id, name: doctor.name })));
    const fields = parsed.fields;
    if (fields.name || fields.phone) clearLoadedPatient();
    const applied: string[] = [];
    const put = (formKey: keyof PatientIntakeValues, value: unknown, voiceKey: string) => {
      if (value === undefined || value === null || String(value).trim() === '') return;
      setValue(formKey, String(value) as never, { shouldDirty: true, shouldValidate: true });
      applied.push(voiceKey);
    };
    put('name', fields.name, 'name');
    put('phone', fields.phone, 'phone');
    put('gender', fields.gender, 'gender');
    put('email', fields.email, 'email');
    put('address', fields.address, 'address');
    put('chief_complaint', fields.chiefComplaint, 'chiefComplaint');
    put('doctor_id', fields.doctorId, 'doctorId');
    put('bp', fields.bp, 'bp');
    put('temperature', fields.temperature, 'temperature');
    put('sugar', fields.sugar, 'sugar');
    put('weight', fields.weight, 'weight');
    put('spo2', fields.spo2, 'spo2');
    put('pulse_rate', fields.pulseRate, 'pulseRate');
    setVoiceFilledFields((current) => [...new Set([...current, ...applied])]);
    showToast({ message: applied.length ? `Voice details applied: ${applied.length}. Review them before saving.` : 'No supported patient fields were recognized. Edit the transcript or fill the form manually.', type: applied.length ? 'success' : 'error' });
  };

  const addReportImages = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: Math.max(1, 10 - reports.length), quality: 0.9 });
      if (result.canceled) return;
      const chosen = result.assets.map((asset, index) => ({ uri: asset.uri, name: asset.fileName || `patient-report-${reports.length + index + 1}.jpg`, type: asset.mimeType || 'image/jpeg', size: asset.fileSize }));
      if (chosen.some((asset) => !['image/jpeg', 'image/png', 'image/webp'].includes(asset.type))) { showToast({ message: 'Reports must be JPEG, PNG, WebP, or PDF files.', type: 'error' }); return; }
      if (chosen.some((asset) => asset.size && asset.size > 5 * 1024 * 1024)) { showToast({ message: 'Each image report must be 5 MB or smaller.', type: 'error' }); return; }
      setReports((current) => [...current, ...chosen.map(({ uri, name, type }) => ({ uri, name, type }))].slice(0, 10));
    } catch { showToast({ message: 'Could not open the photo library.', type: 'error' }); }
  };

  const addReportPdfs = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', multiple: true, copyToCacheDirectory: true });
      if (result.canceled) return;
      const chosen = result.assets.map((asset) => ({ uri: asset.uri, name: asset.name, type: asset.mimeType || 'application/pdf', size: asset.size }));
      if (chosen.some((asset) => asset.size && asset.size > 10 * 1024 * 1024)) { showToast({ message: 'Each PDF report must be 10 MB or smaller.', type: 'error' }); return; }
      setReports((current) => [...current, ...chosen.map(({ uri, name, type }) => ({ uri, name, type }))].slice(0, 10));
    } catch { showToast({ message: 'Could not open the document picker.', type: 'error' }); }
  };

  const loadRecentPatient = async (candidate: Patient) => {
    try {
      const response = await patientApi.getById(candidate.id);
      const patient = response.data;
      const today = formatDate(new Date());
      const appointmentDateValue = patient.appointment_date;
      const patientDate = typeof appointmentDateValue === 'string' ? appointmentDateValue.slice(0, 10) : formatDate(new Date(patient.created_at));
      const activeToday = ['in', 'in progress', 'scheduled'].includes(String(patient.status).toLowerCase()) && patientDate === today;
      const nextPhone = (patient.phone ?? '').replace(/\D/g, '').slice(0, 10);
      const nextDob = typeof patient.date_of_birth === 'string' ? patient.date_of_birth.slice(0, 10) : '';
      setActivePatientId(activeToday ? patient.id : null);
      const code = typeof patient.patient_code === 'string' ? patient.patient_code : '';
      setSelectedPatientCode(activeToday ? '' : code);
      setValue('name', patient.name ?? '');
      setValue('phone', nextPhone);
      setValue('date_of_birth', nextDob);
      if (nextDob) setDobPickerValue(new Date(`${nextDob}T00:00:00`));
      setValue('gender', (patient.gender === 'male' || patient.gender === 'female' || patient.gender === 'other' ? patient.gender : undefined) as PatientIntakeValues['gender']);
      setValue('email', patient.email ?? '');
      setValue('address', patient.address ?? '');
      setValue('chief_complaint', patient.chief_complaint ?? '');
      setValue('doctor_id', String(patient.doctor_id ?? (user?.role === 'doctor' ? user.id : '')));
      setValue('visit_type', activeToday ? ((patient.visit_type === 'revisit' ? 'revisit' : 'new')) : 'revisit');
      setValue('consultation_fees', patient.consultation_fees == null ? '' : String(patient.consultation_fees));
      setExistingReports(Array.isArray(patient.reports) ? patient.reports : []);
      setValue('bp', String(patient.bp ?? patient.vitals?.bp ?? ''));
      setValue('temperature', String(patient.temperature ?? patient.vitals?.temperature ?? ''));
      setValue('sugar', String(patient.sugar ?? patient.vitals?.sugar ?? ''));
      setValue('weight', String(patient.weight ?? patient.vitals?.weight ?? ''));
      setValue('spo2', String(patient.spo2 ?? patient.vitals?.spo2 ?? ''));
      setValue('pulse_rate', String(patient.pulse_rate ?? patient.vitals?.pulse_rate ?? ''));
      setAppointmentDate(new Date(`${today}T00:00:00`));
      setConsentGiven(Boolean(patient.consent_given));
      setReports([]);
      showToast({ message: activeToday ? 'Active patient loaded for update.' : 'Patient loaded for a revisit. Confirm identity and details.', type: 'success' });
    } catch {
      showToast({ message: 'Could not load this patient record. Refresh the list and try again.', type: 'error' });
    }
  };

  const loadMatchedPatientContext = async (patientId: number) => {
    setLoadingMatchedContext(true);
    setMatchedContextFailed(false);
    try {
      const response = await patientApi.getById(patientId);
      setExistingReports(Array.isArray(response.data.reports) ? response.data.reports : []);
    } catch {
      setMatchedContextFailed(true);
      showToast({ message: 'Could not load the existing patient’s report history. Retry before registering the revisit.', type: 'error' });
    } finally {
      setLoadingMatchedContext(false);
    }
  };

  const handleDobChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS !== 'ios') setShowDobPicker(false);
    if (event.type !== 'set' || !selectedDate) return;
    clearLoadedPatient();
    setDobPickerValue(selectedDate);
    setValue('date_of_birth', formatDate(selectedDate), { shouldDirty: true, shouldValidate: true });
  };

  return (
    <Screen scroll keyboard padded>
      <AppHeader title="New patient" onBack={() => router.back()} />

      <View style={styles.form}>
        <View style={[styles.intro, { backgroundColor: colors.primarySoft, borderColor: colors.primary + '33' }]}>
          <Text variant="bodyStrong" color={colors.primaryText}>Reception · Patient registration</Text>
          <Text variant="caption" color={colors.textMuted}>Confirm the patient’s identity first, then record today’s visit and clinical details.</Text>
        </View>

        <View style={[styles.matchCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text variant="bodyStrong">Recent patients</Text>
          <SearchBar value={recentSearch} onChangeText={setRecentSearch} placeholder="Search by name, phone or patient code" />
          {recentPatients.isLoading ? <Text variant="caption" color={colors.textMuted}>Loading recent patients…</Text> : null}
          {recentPatients.isError ? <Button label="Retry recent patients" size="sm" variant="secondary" onPress={() => { void recentPatients.refetch(); }} /> : null}
          {!recentPatients.isLoading && !recentPatients.isError && visibleRecentPatients.length === 0 ? <Text variant="caption" color={colors.textMuted}>No matching recent patients.</Text> : null}
          {visibleRecentPatients.slice(0, 5).map((patient) => {
            const digits = (patient.phone ?? '').replace(/\D/g, '');
            const maskedPhone = digits.length > 4 ? `${'•'.repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}` : 'Phone unavailable';
            return <View key={patient.id} style={styles.reportRow}>
              <View style={styles.recentPatientMeta}>
                <Text variant="label" numberOfLines={1}>{patient.name}</Text>
                <Text variant="caption" color={colors.textMuted} numberOfLines={1}>{maskedPhone}{patient.patient_code ? ` · ${patient.patient_code}` : ''}</Text>
              </View>
              <Button label="Load" size="sm" variant="secondary" fullWidth={false} onPress={() => { void loadRecentPatient(patient); }} />
            </View>;
          })}
        </View>

        <View style={[styles.matchCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text variant="bodyStrong">Reception voice entry</Text>
          <Text variant="caption" color={colors.textMuted}>Dictate patient and visit details in Hindi or English. Review recognized fields before saving.</Text>
          <VoiceField label="Dictation" placeholder="Name Asha, phone 9876543210, gender female, complaint headache" multiline value={dictation} onChangeText={setDictation} voiceLanguage={voiceLanguage} onVoiceLanguageChange={setVoiceLanguage} voiceMode="replace" voiceTitle="Receptionist dictation" />
          <Button label="Review and fill recognized fields" size="sm" variant="secondary" onPress={applyDictation} disabled={!dictation.trim()} />
          {voiceFilledFields.length ? <Text variant="caption" color={colors.primaryText}>Voice filled · {voiceFilledFields.join(', ')}</Text> : null}
        </View>

        <Text variant="eyebrow" color={colors.primaryText}>1 · Patient identification</Text>

        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Full name" placeholder="Patient name" value={value} onChangeText={(text) => { clearLoadedPatient(); onChange(text); }} onBlur={onBlur} error={errors.name?.message} required />
          )}
        />

        <View style={styles.dateField}>
          <Text variant="caption">Date of birth <Text variant="bodyStrong" color={colors.danger}>*</Text></Text>
          {Platform.OS === 'web' ? <WebDateInput value={dobValue || ''} max={formatDate(new Date())} onChange={(value) => { clearLoadedPatient(); setDobPickerValue(value ? new Date(`${value}T00:00:00`) : dobPickerValue); setValue('date_of_birth', value, { shouldDirty: true, shouldValidate: true }); }} /> : <>
            <Button label={dobValue ? new Date(`${dobValue}T00:00:00`).toLocaleDateString('en-IN') : 'Choose date of birth'} variant="secondary" onPress={() => setShowDobPicker((open) => !open)} />
            {showDobPicker ? <DateTimePicker value={dobPickerValue} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} maximumDate={new Date()} onChange={handleDobChange} /> : null}
            {showDobPicker && Platform.OS === 'ios' ? <Button size="sm" label="Done" variant="ghost" onPress={() => setShowDobPicker(false)} /> : null}
          </>}
          {errors.date_of_birth?.message ? <Text variant="caption" color={colors.danger}>{errors.date_of_birth.message}</Text> : null}
        </View>

        <Controller
          control={control}
          name="phone"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Phone" placeholder="10-digit mobile number" keyboardType="phone-pad" maxLength={10} value={value} onChangeText={(text) => { clearLoadedPatient(); onChange(text); }} onBlur={onBlur} error={errors.phone?.message} required />
          )}
        />

        {match.isFetching ? <Text variant="caption" color={colors.textMuted}>Checking for an existing patient…</Text> : null}
        {match.isError && normalizedPhone.length === 10 && trimmedName.length >= 2 && dobValue ? (
          <View style={[styles.matchCard, { borderColor: colors.danger, backgroundColor: colors.surface }]}>
            <Text variant="bodyStrong" color={colors.danger}>Patient verification failed</Text>
            <Text variant="caption" color={colors.textMuted}>Retry the identity check before registering to avoid creating a duplicate record.</Text>
            <Button label="Retry verification" size="sm" variant="secondary" onPress={() => { void match.refetch(); }} />
          </View>
        ) : null}
        {exactMatch && !activePatientId ? (
          <View style={[styles.matchCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
            <Text variant="bodyStrong">Existing patient found: {exactMatch.name}</Text>
            <Text variant="caption" color={colors.textMuted}>
              {exactMatch.patient_code ? `Patient code ${exactMatch.patient_code} · ` : ''}
              {exactMatch.isTodayActive ? 'Already active in today’s queue.' : `Last visit ${exactMatch.last_visit ? new Date(exactMatch.last_visit).toLocaleDateString('en-IN') : 'not recorded'}.`}
            </Text>
            {exactMatch.isTodayActive ? (
              <Button
                label="Open active patient and update"
                size="sm"
                onPress={() => {
                  setActivePatientId(exactMatch.id);
                  setSelectedPatientCode('');
                  setValue('name', exactMatch.name || nameValue);
                  setValue('gender', (exactMatch.gender as 'male' | 'female' | 'other') || 'other');
                  setValue('phone', exactMatch.phone || normalizedPhone);
                  setValue('email', exactMatch.email || '');
                  setValue('address', exactMatch.address || '');
                  setValue('doctor_id', String(exactMatch.doctor_id ?? (user?.role === 'doctor' ? user.id : '')));
                  setValue('consultation_fees', exactMatch.consultation_fees == null ? '' : String(exactMatch.consultation_fees));
                  setValue('visit_type', 'revisit');
                }}
              />
            ) : (
              <Button
                label="Start a revisit for this patient"
                size="sm"
                variant="secondary"
                loading={loadingMatchedContext}
                disabled={loadingMatchedContext}
                onPress={() => {
                  setSelectedPatientCode(exactMatch.patient_code || '');
                  void loadMatchedPatientContext(exactMatch.id);
                  setValue('name', exactMatch.name || nameValue);
                  setValue('gender', (exactMatch.gender as 'male' | 'female' | 'other') || 'other');
                  setValue('phone', exactMatch.phone || normalizedPhone);
                  setValue('email', exactMatch.email || '');
                  setValue('address', exactMatch.address || '');
                  setValue('doctor_id', String(exactMatch.doctor_id ?? (user?.role === 'doctor' ? user.id : '')));
                  setValue('consultation_fees', exactMatch.consultation_fees == null ? '' : String(exactMatch.consultation_fees));
                  setValue('visit_type', 'revisit');
                }}
              />
            )}
            {matchedContextFailed ? <Button label="Retry loading patient history" size="sm" variant="ghost" onPress={() => { void loadMatchedPatientContext(exactMatch.id); }} /> : null}
          </View>
        ) : null}
        {match.data?.data.candidates?.length && !exactMatch ? (
          <Text variant="caption" color={colors.textMuted}>This phone number belongs to another patient. A separate patient record can still be registered.</Text>
        ) : null}

        <View style={styles.divider} />
        <Text variant="eyebrow" color={colors.primaryText}>2 · Visit details</Text>

        <View style={styles.row}>
          <Controller
            control={control}
            name="gender"
            render={({ field: { onChange, value } }) => (
              <Select label="Gender" options={genderOptions} value={value} onChange={onChange} error={errors.gender?.message} required containerStyle={styles.half} />
            )}
          />
          <Controller control={control} name="doctor_id" render={({ field: { onChange, value } }) => (
            <Select label="Assign doctor" options={doctorOptions} value={value} onChange={onChange} error={errors.doctor_id?.message} required containerStyle={styles.half} />
          )} />
        </View>
        {user?.role !== 'doctor' && doctorsError ? <View style={styles.row}><Text variant="caption" color={colors.danger} style={{ flex: 1 }}>Could not load clinic doctors.</Text><Button label="Retry" size="sm" variant="ghost" onPress={() => { void refetchDoctors(); }} /></View> : null}
        {user?.role !== 'doctor' && doctorsLoading ? <Text variant="caption" color={colors.textMuted}>Loading clinic doctors…</Text> : null}

        <View style={styles.dateField}>
          <Text variant="caption">Appointment date</Text>
          {Platform.OS === 'web' ? <WebDateInput value={formatDate(appointmentDate)} min={formatDate(new Date())} onChange={(value) => { if (value) setAppointmentDate(new Date(`${value}T00:00:00`)); }} /> : <>
            <Button label={formatDate(appointmentDate) === formatDate(new Date()) ? 'Today' : appointmentDate.toLocaleDateString('en-IN')} variant="secondary" onPress={() => setShowAppointmentPicker((open) => !open)} />
            {showAppointmentPicker ? <DateTimePicker value={appointmentDate} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'} minimumDate={new Date()} onChange={(event, date) => { if (Platform.OS !== 'ios') setShowAppointmentPicker(false); if (event.type === 'set' && date) setAppointmentDate(date); }} /> : null}
            {showAppointmentPicker && Platform.OS === 'ios' ? <Button size="sm" label="Done" variant="ghost" onPress={() => setShowAppointmentPicker(false)} /> : null}
          </>}
        </View>

        <Controller control={control} name="chief_complaint" render={({ field: { onChange, onBlur, value } }) => (
          <VoiceField label="Chief complaint" placeholder="Describe symptoms or tap the mic" multiline value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={errors.chief_complaint?.message} />
        )} />

        <View style={styles.row}>
          <Controller control={control} name="visit_type" render={({ field: { onChange, value } }) => (
            <Select label="Visit type" options={visitTypeOptions} value={value} onChange={onChange} error={errors.visit_type?.message} required containerStyle={styles.half} />
          )} />
          <Controller control={control} name="consultation_fees" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Consultation fees" placeholder="Optional" keyboardType="decimal-pad" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.consultation_fees?.message} containerStyle={styles.half} />
          )} />
        </View>

        <View style={styles.divider} />
        <Text variant="eyebrow" color={colors.primaryText}>3 · Contact details</Text>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Email" placeholder="Optional email" keyboardType="email-address" autoCapitalize="none" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.email?.message} />
          )}
        />

        <Controller
          control={control}
          name="address"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Address" placeholder="Patient address" multiline value={value} onChangeText={onChange} onBlur={onBlur} error={errors.address?.message} />
          )}
        />

        <View style={styles.divider} />
        <Text variant="eyebrow" color={colors.primaryText} style={styles.section}>4 · Clinical details</Text>
        <Text variant="eyebrow" color={colors.primaryText} style={styles.section}>
          Vitals
        </Text>

        {isPediatricClinic ? <Input label="Head circumference (cm)" placeholder="Optional" keyboardType="decimal-pad" value={headCircumference} onChangeText={setHeadCircumference} /> : null}

        {isPediatricClinic ? <View style={[styles.matchCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text variant="bodyStrong">Birth history · optional</Text>
          <Select label="Term status" options={[{ label: 'Term', value: 'Term' }, { label: 'Near term', value: 'Near term' }, { label: 'Preterm', value: 'Preterm' }]} value={birthHistory.term_status} onChange={(value) => setBirthHistory({ ...birthHistory, term_status: value })} />
          <View style={styles.row}>
            <Input label="Birth weight (kg)" keyboardType="decimal-pad" value={birthHistory.birth_weight} onChangeText={(value) => setBirthHistory({ ...birthHistory, birth_weight: value })} containerStyle={styles.half} />
            <Input label="NICU stay (days)" keyboardType="numeric" value={birthHistory.nicu_stay} onChangeText={(value) => setBirthHistory({ ...birthHistory, nicu_stay: value })} containerStyle={styles.half} />
          </View>
          <Input label="Ventilator days" keyboardType="numeric" value={birthHistory.vent_days} onChangeText={(value) => setBirthHistory({ ...birthHistory, vent_days: value })} />
          <View style={styles.row}>
            <Select label="Cried after birth" options={[{ label: 'Yes', value: 'Yes' }, { label: 'No', value: 'No' }]} value={birthHistory.cried_after_birth} onChange={(value) => setBirthHistory({ ...birthHistory, cried_after_birth: value })} containerStyle={styles.half} />
            <Select label="Ventilator support" options={[{ label: 'Yes', value: 'Yes' }, { label: 'No', value: 'No' }]} value={birthHistory.vent_support} onChange={(value) => setBirthHistory({ ...birthHistory, vent_support: value })} containerStyle={styles.half} />
          </View>
          <View style={styles.row}>
            <Select label="Neonatal seizures" options={[{ label: 'Yes', value: 'Yes' }, { label: 'No', value: 'No' }]} value={birthHistory.neonatal_seizures} onChange={(value) => setBirthHistory({ ...birthHistory, neonatal_seizures: value })} containerStyle={styles.half} />
            <Select label="Hypoglycemia" options={[{ label: 'Yes', value: 'Yes' }, { label: 'No', value: 'No' }]} value={birthHistory.hypoglycemia} onChange={(value) => setBirthHistory({ ...birthHistory, hypoglycemia: value })} containerStyle={styles.half} />
          </View>
          <Input label="Other birth details" multiline value={birthHistory.other} onChangeText={(value) => setBirthHistory({ ...birthHistory, other: value })} />
        </View> : null}

        <View style={[styles.matchCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text variant="bodyStrong">Patient reports · optional · up to 10 files (PDF or images)</Text>
          <View style={styles.row}>
            <Button label="Add PDFs" size="sm" variant="secondary" fullWidth={false} style={styles.attachmentButton} onPress={addReportPdfs} disabled={reports.length >= 10} />
            <Button label="Add images" size="sm" variant="secondary" fullWidth={false} style={styles.attachmentButton} onPress={addReportImages} disabled={reports.length >= 10} />
          </View>
          {reports.map((report, index) => <View key={`${report.uri}-${index}`} style={styles.reportRow}>
            <Text variant="caption" numberOfLines={1} style={{ flex: 1 }}>{report.name}</Text>
            <Button label="Remove" size="sm" variant="ghost" fullWidth={false} onPress={() => setReports((current) => current.filter((_, itemIndex) => itemIndex !== index))} />
          </View>)}
        </View>

        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: consentGiven }} onPress={() => setConsentGiven((value) => !value)} style={styles.consent}>
          <View style={[styles.checkbox, { borderColor: consentGiven ? colors.primary : colors.border, backgroundColor: consentGiven ? colors.primary : 'transparent' }]} />
          <Text variant="caption" color={colors.textMuted}>Patient identity verified</Text>
        </Pressable>

        <View style={styles.row}>
          <Controller
            control={control}
            name="bp"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="BP" placeholder="120/80" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.bp?.message} containerStyle={styles.half} />
            )}
          />
          <Controller
            control={control}
            name="pulse_rate"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Pulse" placeholder="bpm" keyboardType="numeric" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.pulse_rate?.message} containerStyle={styles.half} />
            )}
          />
        </View>

        <View style={styles.row}>
          <Controller
            control={control}
            name="temperature"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Temperature" placeholder="°F" keyboardType="numeric" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.temperature?.message} containerStyle={styles.half} />
            )}
          />
          <Controller
            control={control}
            name="spo2"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="SpO2" placeholder="%" keyboardType="numeric" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.spo2?.message} containerStyle={styles.half} />
            )}
          />
        </View>

        <View style={styles.row}>
          <Controller
            control={control}
            name="sugar"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Sugar" placeholder="mg/dL" keyboardType="numeric" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.sugar?.message} containerStyle={styles.half} />
            )}
          />
          <Controller
            control={control}
            name="weight"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Weight" placeholder="kg" keyboardType="numeric" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.weight?.message} containerStyle={styles.half} />
            )}
          />
        </View>

        <Button
          label={activePatientId ? 'Update active patient' : selectedPatientCode ? 'Register revisit' : 'Register patient'}
          onPress={handleSubmit(onSubmit)}
          loading={createMutation.isPending}
          disabled={Boolean(exactMatch?.isTodayActive && !activePatientId)}
          size="lg"
          style={{ marginTop: 8 }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 14,
    paddingBottom: 40,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  intro: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 5 },
  divider: { height: 1, backgroundColor: '#64748b33', marginVertical: 2 },
  section: {
    marginTop: 8,
  },
  dateField: { gap: 8 },
  matchCard: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  consent: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  checkbox: { width: 20, height: 20, borderWidth: 1.5, borderRadius: 5 },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  reportRow: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%' },
  recentPatientMeta: { flex: 1, minWidth: 0, gap: 2 },
  attachmentButton: { flex: 1, minWidth: 0, paddingHorizontal: 8 },
});
