import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { feedbackApi } from '@/api/endpoints/feedback';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, Card, Input, Screen, Select, Text, type SelectOption } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';
const categories: SelectOption[] = [{ label: 'Product feedback', value: 'product' }, { label: 'Bug report', value: 'bug' }, { label: 'Feature request', value: 'feature' }, { label: 'Other', value: 'other' }];
export default function FeedbackScreen() {
  const router = useRouter(); const [category, setCategory] = useState('product'); const [rating, setRating] = useState(5); const [message, setMessage] = useState('');
  const submit = useMutation({ mutationFn: () => feedbackApi.submit({ rating, category, message }), onSuccess: (r) => { toast.success(r.message || 'Thank you for your feedback'); router.back(); }, onError: (e) => toast.error(e instanceof Error ? e.message : 'Feedback could not be submitted') });
  return <Screen scroll keyboard padded><AppHeader title="Send feedback" fallbackRoute="/(app)/manage" /><Text variant="body">Share a product issue or suggestion with the MedBrainix team.</Text><Card style={styles.card}><Select label="Category" options={categories} value={category} onChange={setCategory} /><Text variant="label">How would you rate MedBrainix?</Text><View style={styles.ratings}>{[1, 2, 3, 4, 5].map((value) => <Button key={value} label={String(value)} size="sm" fullWidth={false} variant={rating === value ? 'primary' : 'secondary'} onPress={() => setRating(value)} />)}</View><Input label="Your feedback" multiline value={message} onChangeText={setMessage} placeholder="Tell us what happened or what would help…" /><Button label="Submit feedback" loading={submit.isPending} disabled={!message.trim()} onPress={() => submit.mutate()} /></Card></Screen>;
}
const styles = StyleSheet.create({ card: { gap: 14, marginTop: 18 }, ratings: { flexDirection: 'row', gap: 8 } });
