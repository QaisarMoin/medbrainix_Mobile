import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { whatsappApi } from '@/api/endpoints/whatsapp';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, Card, EmptyState, Input, Screen, Skeleton, Text } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';
export default function WhatsAppScreen() {
  const qc = useQueryClient(); const [phone, setPhone] = useState('');
  const status = useQuery({ queryKey: ['whatsapp-status'], queryFn: () => whatsappApi.status().then((r) => r.data) });
  const birthdays = useQuery({ queryKey: ['whatsapp-birthdays'], queryFn: () => whatsappApi.birthdayPatients().then((r) => r.data) });
  const test = useMutation({ mutationFn: () => whatsappApi.sendTest(phone), onSuccess: () => toast.success('Test message sent'), onError: (e) => toast.error(e instanceof Error ? e.message : 'Test message failed') });
  const send = useMutation({ mutationFn: () => whatsappApi.sendBirthdayWishes(), onSuccess: (r) => { toast.success(r.message || 'Birthday greetings sent'); void qc.invalidateQueries({ queryKey: ['whatsapp-birthdays'] }); }, onError: (e) => toast.error(e instanceof Error ? e.message : 'Birthday greetings failed') });
  const confirmSend = () => Alert.alert('Send birthday greetings?', 'This sends WhatsApp messages to eligible patients listed below.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Send messages', onPress: () => send.mutate() }]);
  return <Screen scroll padded onRefresh={() => Promise.all([status.refetch(), birthdays.refetch()])} refreshing={status.isFetching || birthdays.isFetching}><AppHeader title="WhatsApp" fallbackRoute="/(app)/manage" />
    {status.isLoading ? <Skeleton height={120} radius={16} /> : <Card style={styles.card}><Text variant="h3">Connection</Text><Text variant="body">{status.data?.configured ? 'WhatsApp messaging is configured for this clinic.' : 'WhatsApp messaging is not configured on the server.'}</Text></Card>}
    <Card style={styles.card}><Text variant="h3">Send a test message</Text><Text variant="caption">This sends a real WhatsApp message to the number you enter.</Text><Input label="Phone number" keyboardType="phone-pad" value={phone} onChangeText={setPhone} /><Button label="Send test message" loading={test.isPending} disabled={!status.data?.configured || phone.replace(/\D/g, '').length < 10} onPress={() => test.mutate()} /></Card>
    <Text variant="h3" style={styles.heading}>Today&apos;s birthdays</Text>
    {birthdays.isLoading ? <Skeleton height={120} radius={16} /> : birthdays.data?.length ? <><View style={styles.list}>{birthdays.data.map((person) => <Card key={person.id} style={styles.row}><Text variant="bodyStrong">{person.name}</Text><Text variant="caption">{person.phone}</Text></Card>)}</View><Button label="Send birthday greetings" variant="secondary" loading={send.isPending} disabled={!status.data?.configured} onPress={confirmSend} /></> : <EmptyState title="No birthday patients today" description="Eligible patients will appear here." />}
  </Screen>;
}
const styles = StyleSheet.create({ card: { gap: 12, marginBottom: 12 }, heading: { marginTop: 20, marginBottom: 10 }, list: { gap: 9, marginBottom: 12 }, row: { gap: 4 } });
