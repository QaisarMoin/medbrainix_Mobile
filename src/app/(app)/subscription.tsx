import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, StyleSheet, View } from 'react-native';
import * as Linking from 'expo-linking';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { clinicApi } from '@/api/endpoints/clinic';
import { subscriptionApi } from '@/api/endpoints/subscription';
import { queryKeys } from '@/api/queryKeys';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, Card, ErrorState, Input, Screen, Skeleton, Text } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';
import { useAuthStore } from '@/store/authStore';
import type { Invoice } from '@/types/models';
import { formatDate, inr } from '@/utils/format';

type InvoiceFilter = 'all' | 'paid' | 'pending' | 'failed';

const invoiceAmount = (invoice: Invoice) => Number(invoice.amount_paid ?? invoice.amount ?? 0) || 0;
const invoiceStatus = (invoice: Invoice) => (invoice.status || (invoiceAmount(invoice) > 0 ? 'paid' : 'failed')).toLowerCase();
const invoiceNumber = (invoice: Invoice) => invoice.invoice_number || `INV-${new Date(invoice.created_at).getFullYear()}-${String(invoice.id).padStart(3, '0')}`;
const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
const csvCell = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;

export default function SubscriptionScreen() {
  const qc = useQueryClient();
  const clinic = useAuthStore((state) => state.user?.clinic_info);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceFilter, setInvoiceFilter] = useState<InvoiceFilter>('all');
  const [invoiceBusy, setInvoiceBusy] = useState<string | null>(null);
  const current = useQuery({ queryKey: queryKeys.subscription, queryFn: () => subscriptionApi.current().then((r) => r.data) });
  const plans = useQuery({ queryKey: queryKeys.plans, queryFn: () => subscriptionApi.plans().then((r) => r.data) });
  const invoices = useQuery({ queryKey: queryKeys.invoices, queryFn: () => clinicApi.subscriptionHistory().then((r) => r.data) });
  const autoRenew = useMutation({ mutationFn: (value: boolean) => subscriptionApi.updateAutoRenew(value), onSuccess: () => { toast.success('Renewal preference updated'); void qc.invalidateQueries({ queryKey: queryKeys.subscription }); }, onError: () => toast.error('Could not update renewal preference') });
  const changePlan = (_key: string) => Alert.alert(
    'Secure checkout required',
    'Plan changes need verified payment. Continue to the MedBrainix website to complete checkout securely.',
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Open website', onPress: () => { void Linking.openURL('https://medbrainix.com/login').catch(() => toast.error('Could not open the MedBrainix website')); } },
    ],
  );
  const filteredInvoices = useMemo(() => (invoices.data || []).filter((invoice) => {
    const search = invoiceSearch.trim().toLowerCase();
    const matchesSearch = !search || [String(invoice.id), invoiceNumber(invoice), invoice.plan, invoice.description]
      .some((value) => String(value || '').toLowerCase().includes(search));
    return matchesSearch && (invoiceFilter === 'all' || invoiceStatus(invoice) === invoiceFilter);
  }), [invoices.data, invoiceSearch, invoiceFilter]);

  const generateInvoicePdf = async (invoice: Invoice, shouldShare: boolean) => {
    setInvoiceBusy(`${invoice.id}-${shouldShare ? 'share' : 'pdf'}`);
    try {
      const amount = invoiceAmount(invoice);
      const status = invoiceStatus(invoice);
      const date = formatDate(invoice.created_at);
      const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>@page{margin:28px}body{font-family:Arial,sans-serif;color:#172033}.head{background:#4f46e5;color:white;padding:24px;border-radius:12px}.row{display:flex;justify-content:space-between;margin:24px 0}.muted{color:#667085}table{width:100%;border-collapse:collapse;margin-top:28px}td,th{text-align:left;padding:13px;border-bottom:1px solid #e5e7eb}th{background:#f8f8ff}.total{text-align:right;font-size:18px;font-weight:bold;color:#4f46e5;margin-top:24px}</style></head><body><div class="head"><h1>MedBrainix</h1><div>Subscription invoice</div></div><div class="row"><div><strong>Bill to</strong><br>${escapeHtml(clinic?.name || 'Your Clinic')}<br>${escapeHtml(clinic?.phone)}<br>${escapeHtml(clinic?.email)}</div><div><strong>${escapeHtml(invoiceNumber(invoice))}</strong><br>Issued: ${escapeHtml(date)}</div></div><table><thead><tr><th>Description</th><th>Type</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead><tbody><tr><td>${escapeHtml(invoice.plan?.replace(/_/g, ' ') || invoice.description || 'Subscription')}</td><td>${escapeHtml(invoice.type || 'Subscription')}</td><td>${escapeHtml(date)}</td><td>${escapeHtml(inr(amount))}</td><td>${escapeHtml(status.toUpperCase())}</td></tr></tbody></table>${invoice.payment_id ? `<p class="muted">Payment ID: ${escapeHtml(invoice.payment_id)} · Method: ${escapeHtml(invoice.payment_method || '—')}</p>` : ''}<div class="total">Total: ${escapeHtml(inr(amount))}</div><p class="muted" style="text-align:center;margin-top:48px">Thank you for using MedBrainix. Electronically generated invoice.</p></body></html>`;
      const pdf = await Print.printToFileAsync({ html });
      if (shouldShare) {
        if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
        await Sharing.shareAsync(pdf.uri, { UTI: '.pdf', mimeType: 'application/pdf', dialogTitle: `Share ${invoiceNumber(invoice)}` });
      } else {
        await Print.printAsync({ uri: pdf.uri });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create the invoice PDF');
    } finally {
      setInvoiceBusy(null);
    }
  };

  const exportInvoices = async () => {
    try {
      const headers = ['Invoice ID', 'Date', 'Plan', 'Amount (INR)', 'Status', 'Type', 'Payment ID', 'Method', 'Email', 'Contact'];
      const rows = filteredInvoices.map((invoice) => [invoiceNumber(invoice), invoice.created_at ? new Date(invoice.created_at).toLocaleDateString('en-IN') : '', invoice.plan?.replace(/_/g, ' ') || '', invoiceAmount(invoice).toFixed(2), invoiceStatus(invoice), invoice.type || 'Subscription', invoice.payment_id || '', invoice.payment_method || '', invoice.payment_email || '', invoice.payment_contact || '']);
      const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
      const file = new File(Paths.cache, `medbrainix-invoices-${Date.now()}.csv`);
      file.create();
      await file.write(csv);
      if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
      await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: 'Export invoices' });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not export invoices');
    }
  };
  if (current.isLoading) return <Screen padded><AppHeader title="Subscription" fallbackRoute="/(app)/manage" /><Skeleton height={180} radius={16} /></Screen>;
  if (current.error) return <Screen padded><AppHeader title="Subscription" fallbackRoute="/(app)/manage" /><ErrorState message="Could not load subscription." onRetry={current.refetch} /></Screen>;
  const value = current.data;
  return <Screen scroll padded onRefresh={() => Promise.all([current.refetch(), plans.refetch(), invoices.refetch()])} refreshing={current.isFetching}>
    <AppHeader title="Subscription and invoices" fallbackRoute="/(app)/manage" />
    <Card style={styles.card}><Text variant="eyebrow">CURRENT PLAN</Text><Text variant="h2">{value?.plan || 'No active plan'}</Text><Text variant="body">{value?.status || 'Unknown'} · {value?.billingCycle || 'Billing cycle not set'}</Text>{value?.endDate ? <Text variant="caption">Ends {formatDate(value.endDate)}</Text> : null}<Button label={value?.autoRenew ? 'Turn off auto-renew' : 'Turn on auto-renew'} variant="secondary" loading={autoRenew.isPending} onPress={() => autoRenew.mutate(!value?.autoRenew)} /></Card>
    <Text variant="h3" style={styles.heading}>Available plans</Text>
    {plans.isLoading ? <Skeleton height={150} radius={16} /> : Object.entries(plans.data || {}).map(([key, plan]) => <Card key={key} style={styles.plan}><View style={styles.row}><Text variant="bodyStrong">{plan.name || key}</Text><Text variant="bodyStrong">₹{plan.monthlyPrice ?? plan.price ?? '—'}</Text></View>{plan.features?.map((feature, i) => <Text key={key + i} variant="caption">• {feature}</Text>)}<Button label="Select plan" variant={key === value?.plan ? 'secondary' : 'primary'} disabled={key === value?.plan} onPress={() => changePlan(key)} /></Card>)}
    <View style={styles.invoiceHeader}><Text variant="h3" style={styles.heading}>Invoices</Text><Button label="Export CSV" size="sm" fullWidth={false} variant="secondary" disabled={!filteredInvoices.length} onPress={() => void exportInvoices()} /></View>
    <Input label="Search invoices" value={invoiceSearch} onChangeText={setInvoiceSearch} placeholder="Invoice number, plan, or ID" />
    <View style={styles.filters}>{(['all', 'paid', 'pending', 'failed'] as InvoiceFilter[]).map((filter) => <Button key={filter} label={filter[0].toUpperCase() + filter.slice(1)} size="sm" fullWidth={false} variant={invoiceFilter === filter ? 'primary' : 'secondary'} onPress={() => setInvoiceFilter(filter)} />)}</View>
    {invoices.isLoading ? <Skeleton height={120} radius={16} /> : filteredInvoices.length ? filteredInvoices.map((invoice) => <Card key={invoice.id} style={styles.plan}><View style={styles.row}><Text variant="bodyStrong">{invoiceNumber(invoice)}</Text><Text variant="bodyStrong">{inr(invoiceAmount(invoice))}</Text></View><Text variant="caption">{invoice.plan?.replace(/_/g, ' ') || invoice.description || 'Subscription'} · {invoiceStatus(invoice)} · {formatDate(invoice.created_at)}</Text><View style={styles.actions}><Button label="Print PDF" size="sm" fullWidth={false} variant="secondary" loading={invoiceBusy === `${invoice.id}-pdf`} disabled={Boolean(invoiceBusy)} onPress={() => void generateInvoicePdf(invoice, false)} /><Button label="Share PDF" size="sm" fullWidth={false} variant="secondary" loading={invoiceBusy === `${invoice.id}-share`} disabled={Boolean(invoiceBusy)} onPress={() => void generateInvoicePdf(invoice, true)} />{invoice.url ? <Button label="Open invoice" size="sm" fullWidth={false} onPress={() => void Linking.openURL(invoice.url!).catch(() => toast.error('Could not open invoice'))} /> : null}</View></Card>) : <Text variant="caption">No matching invoices.</Text>}
  </Screen>;
}
const styles = StyleSheet.create({ card: { gap: 12 }, heading: { marginTop: 24, marginBottom: 10 }, plan: { gap: 10, marginBottom: 10 }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, invoiceHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, filters: { flexDirection: 'row', gap: 8, marginVertical: 12, flexWrap: 'wrap' }, actions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' } });
