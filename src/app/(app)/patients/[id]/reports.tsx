import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image, Linking, Modal, StyleSheet, View, Alert } from 'react-native';
import { patientApi } from '@/api/endpoints/patients';
import { API_BASE_URL } from '@/api/client';
import { queryKeys } from '@/api/queryKeys';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, Card, EmptyState, ErrorState, Screen, Skeleton, Text } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';
import { formatDateTime } from '@/utils/format';
import type { PatientReport } from '@/types/models';
export default function PatientReportsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); const router = useRouter(); const qc = useQueryClient();
  const [reviewReport, setReviewReport] = useState<PatientReport | null>(null); const [reviewPage, setReviewPage] = useState(1); const [totalPages, setTotalPages] = useState(1); const [reviewBusy, setReviewBusy] = useState(false);
  const patient = useQuery({ queryKey: queryKeys.patient(id), queryFn: () => patientApi.getById(id).then((r) => r.data), enabled: Boolean(id) });
  const upload = useMutation({ mutationFn: (files: Array<{ uri: string; name: string; type: string }>) => patientApi.uploadReports(id, files), onSuccess: (r) => { toast.success('Patient reports uploaded'); if (r.data.warnings?.length) toast.info(r.data.warnings.join(', ')); void qc.invalidateQueries({ queryKey: queryKeys.patient(id) }); }, onError: (e) => toast.error(e instanceof Error ? e.message : 'Report upload failed') });
  const pickImages = async () => { try { const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 10, quality: 0.9 }); if (result.canceled) return; const files = result.assets.slice(0, 10).map((asset, i) => ({ uri: asset.uri, name: asset.fileName || 'patient-report-' + (i + 1) + '.jpg', type: asset.mimeType || 'image/jpeg' })); upload.mutate(files); } catch { toast.error('Could not open the photo library'); } };
  const pickPdfs = async () => { try { const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', multiple: true, copyToCacheDirectory: true }); if (result.canceled) return; const files = result.assets.slice(0, 10).map((asset) => ({ uri: asset.uri, name: asset.name, type: asset.mimeType || 'application/pdf' })); upload.mutate(files); } catch { toast.error('Could not open the document picker'); } };
  const deleteReport = (path: string) => Alert.alert('Delete report?', 'This report will be removed from the patient record.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { try { await patientApi.deleteReport(id, path); toast.success('Report deleted'); void qc.invalidateQueries({ queryKey: queryKeys.patient(id) }); } catch { toast.error('Could not delete report'); } } }]);
  const openReport = async (path: string) => { const origin = API_BASE_URL.split('/api')[0]; try { await Linking.openURL(origin + path); } catch { toast.error('Could not open this report'); } };
  const isPdf = (report: PatientReport) => report.type === 'pdf' || report.name.toLowerCase().endsWith('.pdf');
  const reportPageUrl = (report: PatientReport, page: number) => `${API_BASE_URL}/patient/reports/page?reportPath=${encodeURIComponent(report.path)}&page=${page}`;
  const startReview = async (report: PatientReport) => {
    setReviewReport(report); setReviewPage(1); setTotalPages(report.page_count || 1);
    if (!isPdf(report)) return;
    try { const response = await fetch(reportPageUrl(report, 1), { method: 'HEAD' }); const pages = Number(response.headers.get('X-Total-Pages')) || report.page_count || 1; setTotalPages(pages); }
    catch { toast.error('Could not read this PDF page count'); }
  };
  const openPdfPage = async () => {
    if (!reviewReport) return;
    setReviewBusy(true);
    try {
      const file = await File.downloadFileAsync(reportPageUrl(reviewReport, reviewPage), new File(Paths.cache, `patient-report-${id}-${reviewReport.id}-${reviewPage}.pdf`));
      await file.preview({ title: `${reviewReport.name} · page ${reviewPage}` });
    } catch { toast.error('Could not open this PDF page. Check that a PDF viewer is available.'); }
    finally { setReviewBusy(false); }
  };
  if (patient.isLoading) return <Screen padded><Skeleton height={160} radius={16} /></Screen>;
  if (patient.error || !patient.data) return <Screen padded><AppHeader title="Patient reports" onBack={() => router.back()} /><ErrorState message="Could not load patient reports." onRetry={patient.refetch} /></Screen>;
  return <Screen scroll padded onRefresh={patient.refetch} refreshing={patient.isFetching}><AppHeader title="Patient reports" onBack={() => router.back()} /><Text variant="h2">{patient.data.name}</Text><Text variant="caption" style={styles.hint}>Upload report images or PDF documents. Review images here and open PDF pages from this screen.</Text><Button label="Upload report images" onPress={pickImages} loading={upload.isPending} /><Button label="Upload PDF reports" variant="secondary" onPress={pickPdfs} loading={upload.isPending} /><View style={styles.list}>{patient.data.reports?.length ? patient.data.reports.map((report) => <Card key={report.id || report.path} style={styles.card}><View style={styles.body}><Text variant="bodyStrong">{report.name}</Text><Text variant="caption">{report.type.toUpperCase()}{report.uploaded_at ? ' · ' + formatDateTime(report.uploaded_at) : ''}</Text></View><Button size="sm" fullWidth={false} variant="secondary" label="Review" onPress={() => void startReview(report)} /><Button size="sm" fullWidth={false} variant="ghost" label="Open" onPress={() => void openReport(report.path)} /><Button size="sm" fullWidth={false} variant="ghost" label="Delete" onPress={() => deleteReport(report.path)} /></Card>) : <EmptyState title="No reports uploaded" description="Add patient report images for this visit." />}</View>
    <Modal visible={Boolean(reviewReport)} animationType="slide" onRequestClose={() => setReviewReport(null)}><Screen padded><AppHeader title="Report review" onBack={() => setReviewReport(null)} />{reviewReport ? <View style={styles.review}><Text variant="bodyStrong">{reviewReport.name}</Text>{isPdf(reviewReport) ? <><Text variant="caption">Page {reviewPage} of {totalPages}</Text><Button label={reviewBusy ? 'Opening page…' : 'Open current PDF page'} loading={reviewBusy} onPress={() => void openPdfPage()} /><View style={styles.pageControls}><Button label="Previous" variant="secondary" disabled={reviewPage <= 1} onPress={() => setReviewPage((page) => Math.max(1, page - 1))} /><Button label="Next" variant="secondary" disabled={reviewPage >= totalPages} onPress={() => setReviewPage((page) => Math.min(totalPages, page + 1))} /></View></> : <Image source={{ uri: `${API_BASE_URL.split('/api')[0]}${reviewReport.path}` }} style={styles.imagePreview} resizeMode="contain" />}</View> : null}</Screen></Modal>
  </Screen>;
}
const styles = StyleSheet.create({ hint: { marginVertical: 12 }, list: { marginTop: 16, gap: 10 }, card: { flexDirection: 'row', alignItems: 'center', gap: 8 }, body: { flex: 1 }, review: { flex: 1, gap: 14 }, imagePreview: { width: '100%', flex: 1, backgroundColor: '#f3f4f6' }, pageControls: { flexDirection: 'row', gap: 12 } });
