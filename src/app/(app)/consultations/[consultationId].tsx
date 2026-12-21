import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { consultationApi } from '@/api/endpoints/consultations';
import { queryKeys } from '@/api';
import { patientApi } from '@/api/endpoints/patients';
import { clinicApi } from '@/api/endpoints/clinic';
import { doctorProfileApi } from '@/api/endpoints/doctorProfile';
import { AppHeader } from '@/components/layout/AppHeader';
import { Badge, Button, Card, ErrorState, Screen, Skeleton, Text } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';
import { buildPrescriptionHtml } from '@/features/consultation/prescription';
import { formatDateTime } from '@/utils/format';

export default function ConsultationDetailScreen() {
  const { consultationId } = useLocalSearchParams<{ consultationId: string }>();
  const router = useRouter();
  const [busyAction, setBusyAction] = useState<'print' | 'share' | 'upload' | null>(null);
  const query = useQuery({
    queryKey: ['consultation', consultationId],
    queryFn: () => consultationApi.detail(consultationId).then((res) => res.data),
    enabled: Boolean(consultationId),
  });
  const patient = useQuery({
    queryKey: ['patient', 'consultation', query.data?.patient_id],
    queryFn: () => patientApi.getById(query.data!.patient_id).then((res) => res.data),
    enabled: Boolean(query.data?.patient_id),
  });
  const clinic = useQuery({
    queryKey: ['clinic'],
    queryFn: () => clinicApi.get().then((res) => res.data),
    enabled: Boolean(query.data),
  });
  const doctorProfile = useQuery({
    queryKey: queryKeys.doctorProfile,
    queryFn: () => doctorProfileApi.get().then((res) => res.data),
    enabled: Boolean(query.data),
  });
  if (query.isLoading) return <Screen padded><AppHeader title="Visit" onBack={() => router.back()} /><Skeleton height={220} radius={16} /></Screen>;
  if (query.error || !query.data) return <Screen padded><AppHeader title="Visit" onBack={() => router.back()} /><ErrorState message="Could not load consultation." onRetry={query.refetch} /></Screen>;
  const visit = query.data;
  const makePdf = async () => {
    if (!patient.data) throw new Error('Patient details are not available yet.');
    const html = buildPrescriptionHtml(patient.data, visit, clinic.data, doctorProfile.data);
    return Print.printToFileAsync({ html });
  };
  const runAction = async (action: 'print' | 'share' | 'upload') => {
    setBusyAction(action);
    try {
      const pdf = await makePdf();
      if (action === 'print') {
        await Print.printAsync({ uri: pdf.uri });
      } else if (action === 'share') {
        if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
        await Sharing.shareAsync(pdf.uri, { UTI: '.pdf', mimeType: 'application/pdf', dialogTitle: 'Share prescription' });
      } else {
        const filename = `prescription-${visit.id}.pdf`;
        const response = await consultationApi.uploadPrescription(visit.patient_id, {
          uri: pdf.uri,
          name: filename,
          type: 'application/pdf',
        });
        toast.success(response.data?.url ? 'Prescription uploaded successfully' : 'Prescription upload completed');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create the prescription PDF');
    } finally {
      setBusyAction(null);
    }
  };
  return (
    <Screen scroll padded onRefresh={query.refetch} refreshing={query.isFetching}>
      <AppHeader title="Consultation" onBack={() => router.back()} />
      <Card style={styles.card}>
        <Text variant="caption">{formatDateTime(visit.created_at)}</Text>
        <Text variant="h2">{visit.diagnosis_provisional || 'Consultation'}</Text>
        {visit.diagnosis_notes ? <Text variant="body">{visit.diagnosis_notes}</Text> : null}
        {visit.voice_transcript ? <><Text variant="eyebrow">Dictation</Text><Text variant="body">{visit.voice_transcript}</Text></> : null}
      </Card>
      <Card style={styles.card}>
        <Text variant="h3">Prescription PDF</Text>
        <Text variant="caption">Create a clinic-branded PDF from this saved visit, then print, share, or upload it.</Text>
        {patient.isError ? <Text variant="caption">Patient details could not be loaded. Retry the visit to try again.</Text> : null}
        <Button label="Print prescription" variant="secondary" loading={busyAction === 'print'} disabled={!patient.data || Boolean(busyAction)} onPress={() => void runAction('print')} />
        <Button label="Share PDF" variant="secondary" loading={busyAction === 'share'} disabled={!patient.data || Boolean(busyAction)} onPress={() => void runAction('share')} />
        <Button label="Upload prescription" loading={busyAction === 'upload'} disabled={!patient.data || Boolean(busyAction)} onPress={() => void runAction('upload')} />
      </Card>
      {visit.medications?.length ? <Card style={styles.card}><Text variant="h3">Medications</Text>{visit.medications.map((item, i) => <View key={String(item.id ?? i)} style={styles.row}><Text variant="bodyStrong">{item.name}</Text><Text variant="caption">{[item.dosage, item.duration].filter(Boolean).join(' · ')}</Text></View>)}</Card> : null}
      {visit.tests_recommended?.length ? <Card style={styles.card}><Text variant="h3">Recommended tests</Text>{visit.tests_recommended.map((item, i) => <View key={String(item.id ?? i)} style={styles.row}><Text variant="bodyStrong">{item.name}</Text><Badge label={item.urgency || 'Routine'} /></View>)}</Card> : null}
      {visit.follow_up_days ? <Card style={styles.card}><Text variant="h3">Follow-up</Text><Text variant="body">In {visit.follow_up_days} days</Text>{visit.follow_up_instructions ? <Text variant="caption">{visit.follow_up_instructions}</Text> : null}</Card> : null}
    </Screen>
  );
}
const styles = StyleSheet.create({ card: { gap: 12, marginBottom: 12 }, row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' } });
