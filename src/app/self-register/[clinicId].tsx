import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Keyboard, StyleSheet } from 'react-native';
import { z } from 'zod';
import { publicApi } from '@/api/endpoints/public';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button, Card, ErrorState, Input, Screen, Select, Skeleton, Text, type SelectOption } from '@/components/ui';
import { toast } from '@/components/feedback/toastStore';
const schema = z.object({ name: z.string().min(2, 'Enter your name'), date_of_birth: z.string().min(8, 'Enter date as YYYY-MM-DD'), gender: z.string().min(1), phone: z.string().min(10, 'Enter a valid phone number'), doctor_id: z.string().min(1), consent_given: z.boolean().refine(Boolean, 'Consent is required') });
type Values = z.infer<typeof schema>;
const genders: SelectOption[] = [{ label: 'Female', value: 'female' }, { label: 'Male', value: 'male' }, { label: 'Other', value: 'other' }];
export default function SelfRegisterScreen() {
  const { clinicId } = useLocalSearchParams<{ clinicId: string }>(); const router = useRouter(); const [busy, setBusy] = useState(false);
  const clinic = useQuery({ queryKey: ['public-clinic', clinicId], queryFn: () => publicApi.clinic(clinicId).then((r) => r.data), enabled: Boolean(clinicId) });
  const doctors = (clinic.data?.doctors || []) as Array<{ id: number | string; name: string }>;
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: '', date_of_birth: '', gender: '', phone: '', doctor_id: '', consent_given: false } });
  const submit = form.handleSubmit(async (values) => { Keyboard.dismiss(); setBusy(true); try { await publicApi.register({ clinic_id: clinicId, doctor_id: values.doctor_id, name: values.name, date_of_birth: values.date_of_birth, phone: values.phone, gender: values.gender, consent_given: values.consent_given }); router.replace({ pathname: '/waiting/[clinicId]', params: { clinicId, phone: values.phone } }); } catch (e) { toast.error(e instanceof Error ? e.message : 'Registration failed'); } finally { setBusy(false); } });
  if (clinic.isLoading) return <Screen padded><Skeleton height={100} radius={16} /><Skeleton height={240} radius={16} /></Screen>;
  if (clinic.error || !clinic.data) return <Screen padded><ErrorState message="Clinic registration is unavailable." onRetry={clinic.refetch} /></Screen>;
  return <Screen scroll keyboard padded><AppHeader title="Patient registration" /><Text variant="h2">{clinic.data.name}</Text><Text variant="body" style={styles.subtitle}>Register for your visit. Your information will be shared with this clinic.</Text><Card style={styles.form}>
    <Controller control={form.control} name="name" render={({ field }) => <Input label="Full name" value={field.value} onChangeText={field.onChange} error={form.formState.errors.name?.message} />} />
    <Controller control={form.control} name="date_of_birth" render={({ field }) => <Input label="Date of birth" placeholder="YYYY-MM-DD" value={field.value} onChangeText={field.onChange} error={form.formState.errors.date_of_birth?.message} />} />
    <Controller control={form.control} name="gender" render={({ field }) => <Select label="Gender" options={genders} value={field.value} onChange={field.onChange} error={form.formState.errors.gender?.message} />} />
    <Controller control={form.control} name="phone" render={({ field }) => <Input label="Phone" keyboardType="phone-pad" value={field.value} onChangeText={field.onChange} error={form.formState.errors.phone?.message} />} />
    {doctors.length ? <Controller control={form.control} name="doctor_id" render={({ field }) => <Select label="Doctor" options={doctors.map((d) => ({ label: d.name, value: String(d.id) }))} value={field.value} onChange={field.onChange} error={form.formState.errors.doctor_id?.message} />} /> : <Text variant="caption">This clinic has not published a doctor list.</Text>}
    <Button label={form.watch('consent_given') ? 'Consent recorded' : 'I consent to share these details with the clinic'} variant={form.watch('consent_given') ? 'primary' : 'secondary'} onPress={() => form.setValue('consent_given', !form.getValues('consent_given'), { shouldValidate: true })} />
    {form.formState.errors.consent_given?.message ? <Text variant="caption" color="#e11d48">{form.formState.errors.consent_given.message}</Text> : null}<Button label="Register" loading={busy} onPress={submit} />
  </Card></Screen>;
}
const styles = StyleSheet.create({ subtitle: { marginTop: 6, marginBottom: 18 }, form: { gap: 14 } });
