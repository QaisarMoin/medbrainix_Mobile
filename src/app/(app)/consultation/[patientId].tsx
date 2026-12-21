import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Sparkles, Save } from 'lucide-react-native';
import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { Alert, Modal, StyleSheet, View, Keyboard } from 'react-native';

import { consultationApi } from '@/api/endpoints/consultations';
import { patientApi } from '@/api/endpoints/patients';
import { settingsApi, type OrderSet } from '@/api/endpoints/settings';
import { queryKeys } from '@/api/queryKeys';
import { AppHeader } from '@/components/layout/AppHeader';
import { VoiceField } from '@/components/voice/VoiceField';
import { Avatar, Button, Card, ErrorState, Input, Screen, SectionHeader, Skeleton, Text } from '@/components/ui';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/authStore';
import { showToast } from '@/components/feedback/toastStore';
import { consultationSchema, type ConsultationValues } from '@/utils/validation';
import { extractMedicalData, normalizeAiResult, type NormalizedAiResult } from '@/features/consultation/ai';
import type { AiAnalysis, FoodRelation, Timing } from '@/types/models';
import { ageLabel, genderLabel } from '@/utils/format';

export default function ConsultationScreen() {
  const { patientId } = useLocalSearchParams<{ patientId: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [aiResult, setAiResult] = useState<NormalizedAiResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [dictation, setDictation] = useState('');
  const [voiceLanguage, setVoiceLanguage] = useState('en-IN');
  const [appliedProtocols, setAppliedProtocols] = useState<number[]>([]);
  const [editor, setEditor] = useState<'medicine' | 'test' | 'advice' | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | number | null>(null);
  const [itemForm, setItemForm] = useState({ name: '', dosage: '', timing: 'morning, night', foodRelation: 'afterFood', duration: '5 days', instructions: '', category: 'laboratory', urgency: 'routine' });

  const {
    data: patient,
    isLoading: patientLoading,
    error: patientError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.patient(patientId),
    queryFn: () => patientApi.getById(patientId).then((res) => res.data),
  });

  const { data: latestConsultation, isLoading: latestLoading } = useQuery({
    queryKey: queryKeys.latestConsultation(patientId),
    queryFn: () => consultationApi.latest(patientId).then((res) => res.data),
    enabled: Boolean(patientId),
  });
  const protocols = useQuery({ queryKey: ['clinic-order-sets'], queryFn: () => settingsApi.orderSets().then((r) => r.data) });

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ConsultationValues>({
    resolver: zodResolver(consultationSchema),
    defaultValues: {
      diagnosisProvisional: latestConsultation?.diagnosis_provisional ?? '',
      diagnosisNotes: latestConsultation?.diagnosis_notes ?? '',
      followUpDays: latestConsultation?.follow_up_days ?? 7,
      followUpInstructions: latestConsultation?.follow_up_instructions ?? '',
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values: ConsultationValues) =>
      consultationApi.save({
        patientId: Number(patientId),
        doctorId: user?.id,
        chiefComplaint: patient?.chief_complaint || undefined,
        voiceTranscript: dictation || undefined,
        vitals: patient?.vitals || undefined,
        diagnosisProvisional: values.diagnosisProvisional,
        diagnosisNotes: values.diagnosisNotes || undefined,
        testsRecommended: aiResult?.testsRecommended ?? [],
        medications: aiResult?.medications ?? [],
        doctorAdvice: aiResult?.doctorAdvice ?? [],
        followUpDays: values.followUpDays,
        followUpInstructions: values.followUpInstructions || undefined,
        aiAnalysis: aiResult
          ? {
              diagnosis: aiResult.diagnosis,
              testsRecommended: aiResult.testsRecommended,
              medications: aiResult.medications,
              doctorAdvice: aiResult.doctorAdvice,
              followUp: aiResult.followUp,
            }
          : null,
      }),
    onSuccess: () => {
      showToast({ message: 'Consultation saved', type: 'success' });
      void queryClient.invalidateQueries({ queryKey: queryKeys.latestConsultation(patientId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.patient(patientId) });
      router.back();
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Failed to save consultation';
      showToast({ message, type: 'error' });
    },
  });

  const handleAiExtract = async () => {
    if (!dictation.trim()) {
      showToast({ message: 'Dictate something first, then extract', type: 'warning' });
      return;
    }
    Keyboard.dismiss();
    setAiLoading(true);
    try {
      const result = await extractMedicalData(dictation, {
        language: voiceLanguage.startsWith('hi') ? 'hindi' : 'en',
        patientName: patient?.name,
        doctorName: user?.name,
        clinicName: user?.clinic_info?.name,
      });
      setAiResult(result);
      setValue('diagnosisProvisional', result.diagnosis.provisional, { shouldValidate: true });
      setValue('diagnosisNotes', result.diagnosis.notes, { shouldValidate: false });
      setValue('followUpDays', result.followUp.afterDays, { shouldValidate: true });
      setValue('followUpInstructions', result.followUp.instructions, { shouldValidate: false });
      showToast({ message: 'AI extracted consultation details', type: 'success' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI extraction failed';
      showToast({ message, type: 'error' });
    } finally {
      setAiLoading(false);
    }
  };

  const matchingProtocols = (protocols.data || []).filter((pkg) => {
    if (appliedProtocols.includes(pkg.id)) return false;
    const diagnosis = aiResult?.diagnosis.provisional || '';
    if (!diagnosis.trim()) return false;
    const normalized = diagnosis.toLowerCase();
    const keywords = (pkg.disease_keywords || '').split(',').map((part) => part.trim().toLowerCase()).filter((part) => part.length >= 2);
    return keywords.some((keyword) => normalized.includes(keyword) || keyword.includes(normalized)) || (pkg.package_name || '').toLowerCase().includes(normalized);
  });

  const applyProtocol = (pkg: OrderSet) => {
    const current = aiResult || normalizeAiResult({});
    const age = Number(patient?.age);
    const outsideAge = Number.isFinite(age) && ((pkg.target_age_group === 'PEDIATRIC' && age > 12) || (pkg.target_age_group === 'ADULT' && age < 12) || age < Number(pkg.min_age ?? 0) || age > Number(pkg.max_age ?? 120));
    const performApply = () => {
      const prepared = normalizeAiResult({
        medications: (pkg.medicines || []).map((medicine) => ({ ...medicine, foodRelation: medicine.food_relation, instructions: medicine.medium_instructions })),
        testsRecommended: (pkg.tests || []).map((test) => ({ ...test, category: test.category || test.test_category })),
        doctorAdvice: pkg.doctor_advice ? [{ text: pkg.doctor_advice }] : [],
        followUp: { afterDays: pkg.follow_up_days ?? current.followUp.afterDays, instructions: current.followUp.instructions },
      } as unknown as AiAnalysis);
      const mergeUnique = <T extends { name: string }>(left: T[], right: T[]) => [...left, ...right.filter((candidate) => !left.some((item) => item.name.trim().toLowerCase() === candidate.name.trim().toLowerCase()))];
      setAiResult({
        ...current,
        medications: mergeUnique(prepared.medications, current.medications),
        testsRecommended: mergeUnique(prepared.testsRecommended, current.testsRecommended),
        doctorAdvice: [...current.doctorAdvice, ...prepared.doctorAdvice.filter((advice) => !current.doctorAdvice.some((item) => item.text.toLowerCase() === advice.text.toLowerCase()))],
        followUp: { afterDays: pkg.follow_up_days ?? current.followUp.afterDays, instructions: current.followUp.instructions },
      });
      setValue('followUpDays', pkg.follow_up_days ?? current.followUp.afterDays, { shouldValidate: true });
      setAppliedProtocols((ids) => [...ids, pkg.id]);
      showToast({ message: `Applied ${pkg.package_name}. Review all medicines and doses before saving.`, type: 'success' });
    };
    Alert.alert(outsideAge ? 'Age range warning' : 'Apply care protocol?', outsideAge ? `This protocol is configured for ${pkg.target_age_group || 'a different age range'} (${pkg.min_age ?? 0}–${pkg.max_age ?? 120} years). Check every dose before applying it.` : `${pkg.package_name} will add its medicines, tests, advice, and follow-up. Review the result before saving.`, [{ text: 'Cancel', style: 'cancel' }, { text: outsideAge ? 'Review protocol' : 'Apply', onPress: performApply }]);
  };

  const openClinicalEditor = (kind: 'medicine' | 'test', item?: NormalizedAiResult['medications'][number] | NormalizedAiResult['testsRecommended'][number]) => {
    setEditor(kind);
    setEditingItemId(item?.id ?? null);
    if (kind === 'medicine' && item) {
      const med = item as NormalizedAiResult['medications'][number];
      setItemForm({ name: med.name, dosage: med.dosage || '', timing: med.timing?.join(', ') || 'morning', foodRelation: med.foodRelation || 'afterFood', duration: med.duration || '', instructions: med.instructions || '', category: 'laboratory', urgency: 'routine' });
    } else if (kind === 'test' && item) {
      const test = item as NormalizedAiResult['testsRecommended'][number];
      setItemForm({ name: test.name, dosage: '', timing: 'morning, night', foodRelation: 'afterFood', duration: '', instructions: test.instructions || '', category: test.category || 'laboratory', urgency: test.urgency || 'routine' });
    } else {
      setItemForm({ name: '', dosage: '', timing: 'morning, night', foodRelation: 'afterFood', duration: '5 days', instructions: '', category: 'laboratory', urgency: 'routine' });
    }
  };

  const openAdviceEditor = (item?: NormalizedAiResult['doctorAdvice'][number]) => {
    setEditor('advice');
    setEditingItemId(item?.id ?? null);
    setItemForm({ name: item?.text || '', dosage: '', timing: '', foodRelation: '', duration: '', instructions: '', category: '', urgency: '' });
  };

  const saveClinicalItem = () => {
    if (!itemForm.name.trim() || !editor) return;
    const current = aiResult || normalizeAiResult({});
    const id = editingItemId ?? Date.now();
    if (editor === 'advice') {
      const item = { id, text: itemForm.name.trim() };
      const doctorAdvice = editingItemId ? current.doctorAdvice.map((value) => value.id === editingItemId ? item : value) : [...current.doctorAdvice, item];
      setAiResult(normalizeAiResult({ ...current, doctorAdvice }));
    } else if (editor === 'medicine') {
      const item = { id, name: itemForm.name.trim(), dosage: itemForm.dosage || 'As directed', timing: itemForm.timing.split(',').map((v) => v.trim().toLowerCase()).filter(Boolean) as Timing[], foodRelation: itemForm.foodRelation as FoodRelation, duration: itemForm.duration || 'As directed', instructions: itemForm.instructions, status: 'ACTIVE' as const };
      const medications = editingItemId ? current.medications.map((value) => value.id === editingItemId ? item : value) : [...current.medications, item];
      setAiResult(normalizeAiResult({ ...current, medications }));
    } else {
      const item = { id, name: itemForm.name.trim(), category: itemForm.category, urgency: itemForm.urgency, instructions: itemForm.instructions, status: 'ACTIVE' as const };
      const testsRecommended = editingItemId ? current.testsRecommended.map((value) => value.id === editingItemId ? item : value) : [...current.testsRecommended, item];
      setAiResult(normalizeAiResult({ ...current, testsRecommended }));
    }
    setEditor(null);
  };

  const removeClinicalItem = (kind: 'medicine' | 'test' | 'advice', id: string | number) => {
    const current = aiResult || normalizeAiResult({});
    const next = kind === 'medicine' ? { ...current, medications: current.medications.filter((item) => item.id !== id) } : kind === 'test' ? { ...current, testsRecommended: current.testsRecommended.filter((item) => item.id !== id) } : { ...current, doctorAdvice: current.doctorAdvice.filter((item) => item.id !== id) };
    setAiResult(normalizeAiResult(next));
  };

  const onSubmit = (values: ConsultationValues) => {
    Keyboard.dismiss();
    saveMutation.mutate(values);
  };

  if (patientLoading || latestLoading) {
    return (
      <Screen padded>
        <Skeleton height={100} borderRadius={16} />
        <Skeleton height={120} borderRadius={16} />
        <Skeleton height={200} borderRadius={16} />
      </Screen>
    );
  }

  if (patientError || !patient) {
    return (
      <Screen padded>
        <AppHeader title="Consultation" onBack={() => router.back()} />
        <ErrorState message="Could not load patient." onRetry={refetch} />
      </Screen>
    );
  }

  return (
    <Screen scroll keyboard padded onRefresh={refetch} refreshing={patientLoading}>
      <AppHeader title="Consultation" onBack={() => router.back()} />

      <Card style={styles.patientCard}>
        <View style={styles.patientRow}>
          <Avatar name={patient.name} size={52} />
          <View style={styles.patientBody}>
            <Text variant="h3" numberOfLines={1}>
              {patient.name}
            </Text>
            <Text variant="body" color={colors.textMuted}>
              {ageLabel(patient)} · {genderLabel(patient.gender)}
            </Text>
          </View>
        </View>
        {patient.chief_complaint ? (
          <View style={styles.complaint}>
            <Text variant="caption" color={colors.textMuted}>
              Chief complaint
            </Text>
            <Text variant="body">{patient.chief_complaint}</Text>
          </View>
        ) : null}
      </Card>

      <SectionHeader title="Voice dictation" />
      <Card>
        <VoiceField
          label="Dictate consultation"
          placeholder="Say 'Hey Maddy' then describe symptoms, diagnosis, medicines, tests, and advice. Tap extract when done."
          multiline
          value={dictation}
          onChangeText={setDictation}
          voiceMode="append"
          voiceTitle="Consultation dictation"
          voiceLanguage={voiceLanguage}
          onVoiceLanguageChange={setVoiceLanguage}
        />
        <Button
          label={aiLoading ? 'Extracting with AI…' : 'Extract medical data'}
          variant="secondary"
          icon={<Sparkles size={18} color={colors.text} />}
          onPress={handleAiExtract}
          loading={aiLoading}
          style={{ marginTop: 12 }}
        />
      </Card>

      <SectionHeader title="Diagnosis" />
      <Card>
        <Controller
          control={control}
          name="diagnosisProvisional"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Provisional diagnosis" placeholder="Enter diagnosis" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.diagnosisProvisional?.message} required />
          )}
        />
        <Controller
          control={control}
          name="diagnosisNotes"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Notes" placeholder="Additional notes" multiline value={value} onChangeText={onChange} onBlur={onBlur} error={errors.diagnosisNotes?.message} />
          )}
        />
      </Card>

      <SectionHeader title="Medications" action={<Button label="Add" size="sm" fullWidth={false} onPress={() => openClinicalEditor('medicine')} />} />
      {aiResult?.medications.length ? <Card style={styles.clinicalList}>{aiResult.medications.map((med) => <View key={String(med.id)} style={styles.clinicalRow}><View style={styles.clinicalCopy}><Text variant="bodyStrong">{med.name}</Text><Text variant="caption">{[med.dosage, med.timing?.join(', '), med.foodRelation, med.duration].filter(Boolean).join(' · ')}</Text>{med.instructions ? <Text variant="caption">{med.instructions}</Text> : null}</View><Button size="sm" fullWidth={false} variant="secondary" label="Edit" onPress={() => openClinicalEditor('medicine', med)} /><Button size="sm" fullWidth={false} variant="ghost" label="Remove" onPress={() => removeClinicalItem('medicine', med.id)} /></View>)}</Card> : <Text variant="caption">No medicines added yet. Extract from dictation, apply a care protocol, or add one manually.</Text>}

      <SectionHeader title="Recommended tests" action={<Button label="Add" size="sm" fullWidth={false} onPress={() => openClinicalEditor('test')} />} />
      {aiResult?.testsRecommended.length ? <Card style={styles.clinicalList}>{aiResult.testsRecommended.map((test) => <View key={String(test.id)} style={styles.clinicalRow}><View style={styles.clinicalCopy}><Text variant="bodyStrong">{test.name}</Text><Text variant="caption">{test.category} · {test.urgency}</Text>{test.instructions ? <Text variant="caption">{test.instructions}</Text> : null}</View><Button size="sm" fullWidth={false} variant="secondary" label="Edit" onPress={() => openClinicalEditor('test', test)} /><Button size="sm" fullWidth={false} variant="ghost" label="Remove" onPress={() => removeClinicalItem('test', test.id)} /></View>)}</Card> : <Text variant="caption">No tests added yet.</Text>}

      <SectionHeader title="Doctor advice" action={<Button label="Add" size="sm" fullWidth={false} onPress={() => openAdviceEditor()} />} />
      {aiResult?.doctorAdvice.length ? aiResult.doctorAdvice.map((advice) => <Card key={String(advice.id)} style={styles.clinicalRow}><Text variant="body" style={styles.clinicalCopy}>{advice.text}</Text><Button size="sm" fullWidth={false} variant="secondary" label="Edit" onPress={() => openAdviceEditor(advice)} /><Button size="sm" fullWidth={false} variant="ghost" label="Remove" onPress={() => removeClinicalItem('advice', advice.id)} /></Card>) : <Text variant="caption">No advice added yet.</Text>}

      {matchingProtocols.length ? <><SectionHeader title="Matching care protocols" /><Text variant="caption">Review the patient’s age, medications, and doses before applying a clinic protocol.</Text>{matchingProtocols.map((pkg) => <Card key={pkg.id} style={styles.protocolCard}><Text variant="bodyStrong">{pkg.package_name}</Text><Text variant="caption">{pkg.target_age_group || 'ALL'} · {pkg.min_age ?? 0}–{pkg.max_age ?? 120} years · {pkg.medicines?.length || 0} medicines · {pkg.tests?.length || 0} tests</Text><Button label="Review and apply" variant="secondary" onPress={() => applyProtocol(pkg)} /></Card>)}</> : null}

      <SectionHeader title="Follow-up" />
      <Card>
        <View style={styles.row}>
          <Controller
            control={control}
            name="followUpDays"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="After (days)"
                placeholder="7"
                keyboardType="number-pad"
                value={value ? String(value) : ''}
                onChangeText={(text) => onChange(text ? Number(text) : 0)}
                onBlur={onBlur}
                error={errors.followUpDays?.message}
                required
                containerStyle={styles.half}
              />
            )}
          />
        </View>
        <Controller
          control={control}
          name="followUpInstructions"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Instructions" placeholder="Follow-up instructions" multiline value={value} onChangeText={onChange} onBlur={onBlur} error={errors.followUpInstructions?.message} />
          )}
        />
      </Card>

      <Button
        label="Save consultation"
        icon={<Save size={18} color="#fff" />}
        onPress={handleSubmit(onSubmit)}
        loading={saveMutation.isPending}
        size="lg"
        style={{ marginTop: 8, marginBottom: 24 }}
      />
      <Modal visible={Boolean(editor)} animationType="slide" onRequestClose={() => setEditor(null)}>
        <Screen scroll keyboard padded><AppHeader title={`${editingItemId ? 'Edit' : 'Add'} ${editor === 'medicine' ? 'medicine' : editor === 'test' ? 'test' : 'advice'}`} onBack={() => setEditor(null)} /><Card style={styles.editorCard}>
          <Input label={editor === 'advice' ? 'Advice' : 'Name'} multiline={editor === 'advice'} value={itemForm.name} onChangeText={(name) => setItemForm({ ...itemForm, name })} required />
          {editor === 'medicine' ? <>
            <Input label="Dosage" value={itemForm.dosage} onChangeText={(dosage) => setItemForm({ ...itemForm, dosage })} placeholder="1 tablet" />
            <Input label="Timing (comma separated)" value={itemForm.timing} onChangeText={(timing) => setItemForm({ ...itemForm, timing })} placeholder="morning, night" />
            <Input label="Food relation" value={itemForm.foodRelation} onChangeText={(foodRelation) => setItemForm({ ...itemForm, foodRelation })} />
            <Input label="Duration" value={itemForm.duration} onChangeText={(duration) => setItemForm({ ...itemForm, duration })} placeholder="5 days" />
          </> : editor === 'test' ? <>
            <Input label="Category" value={itemForm.category} onChangeText={(category) => setItemForm({ ...itemForm, category })} />
            <Input label="Urgency" value={itemForm.urgency} onChangeText={(urgency) => setItemForm({ ...itemForm, urgency })} />
          </> : null}
          {editor !== 'advice' ? <Input label="Instructions" multiline value={itemForm.instructions} onChangeText={(instructions) => setItemForm({ ...itemForm, instructions })} /> : null}
          <Button label={editor === 'advice' ? 'Save advice' : 'Save item'} disabled={!itemForm.name.trim()} onPress={saveClinicalItem} />
          <Button label="Cancel" variant="ghost" onPress={() => setEditor(null)} />
        </Card></Screen>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  patientCard: {
    gap: 12,
  },
  patientRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  patientBody: {
    flex: 1,
    gap: 2,
  },
  complaint: {
    gap: 2,
  },
  clinicalList: { gap: 8 },
  clinicalRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e2e8f0' },
  clinicalCopy: { flex: 1, gap: 2 },
  editorCard: { gap: 12 },
  protocolCard: { gap: 8, marginBottom: 10 },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
});
