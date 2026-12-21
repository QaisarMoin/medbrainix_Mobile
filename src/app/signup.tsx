import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { StyleSheet, View, Keyboard } from 'react-native';

import { Screen, Text, Input, Button, Select, type SelectOption } from '@/components/ui';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/authStore';
import { clinicDetailsBaseSchema, billingSchema, type ClinicDetailsValues, type BillingValues } from '@/utils/validation';
import { toast } from '@/components/feedback/toastStore';

const planOptions: SelectOption[] = [
  { label: 'Single doctor', value: 'single', description: 'One doctor, one clinic' },
  { label: 'Multiple doctors', value: 'multiple', description: 'Grow with more doctors' },
];

const cycleOptions: SelectOption[] = [
  { label: 'Monthly billing', value: 'monthly' },
  { label: 'Yearly billing', value: 'yearly' },
];

type SignupFormValues = ClinicDetailsValues & BillingValues;

const combinedSchema = clinicDetailsBaseSchema
  .merge(billingSchema)
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function SignupScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const register = useAuthStore((state) => state.register);
  const [isLoading, setIsLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(combinedSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      clinic_name: '',
      clinic_phone: '',
      clinic_address: '',
      plan_type: 'single',
      billing_cycle: 'monthly',
      card_holder_name: '',
      card_number: '',
      card_expiry: '',
      card_cvv: '',
    },
  });

  const onSubmit = async (values: SignupFormValues) => {
    Keyboard.dismiss();
    setIsLoading(true);
    try {
      await register({
        name: values.name,
        email: values.email,
        password: values.password,
        role: 'admin',
        clinic_name: values.clinic_name,
        clinic_phone: values.clinic_phone,
        clinic_address: values.clinic_address,
        target_plan_type: values.plan_type,
        target_billing_cycle: values.billing_cycle,
        card_holder_name: values.card_holder_name,
        card_number: values.card_number,
        card_expiry: values.card_expiry,
        card_cvv: values.card_cvv,
      });
      toast.success('Clinic created successfully');
      router.replace('/home');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Registration failed. Please try again.';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Screen scroll keyboard padded>
      <View style={styles.header}>
        <Text variant="h1" align="center">
          Create your clinic
        </Text>
        <Text variant="body" color={colors.textMuted} align="center">
          Set up MedBrainix for your practice
        </Text>
      </View>

      <View style={styles.form}>
        <Text variant="eyebrow" color={colors.primaryText}>
          Admin account
        </Text>

        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Your name" placeholder="Dr. Full Name" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.name?.message} />
          )}
        />

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Email"
              placeholder="admin@clinic.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.email?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Password" placeholder="Create a password" secureTextEntry value={value} onChangeText={onChange} onBlur={onBlur} error={errors.password?.message} />
          )}
        />

        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Confirm password" placeholder="Confirm password" secureTextEntry value={value} onChangeText={onChange} onBlur={onBlur} error={errors.confirmPassword?.message} />
          )}
        />

        <Text variant="eyebrow" color={colors.primaryText} style={styles.section}>
          Clinic details
        </Text>

        <Controller
          control={control}
          name="clinic_name"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Clinic name" placeholder="Your clinic name" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.clinic_name?.message} />
          )}
        />

        <Controller
          control={control}
          name="clinic_phone"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Clinic phone"
              placeholder="10-digit phone number"
              keyboardType="phone-pad"
              maxLength={10}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.clinic_phone?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="clinic_address"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Clinic address"
              placeholder="Street, city, state"
              multiline
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.clinic_address?.message}
            />
          )}
        />

        <Text variant="eyebrow" color={colors.primaryText} style={styles.section}>
          Plan & billing
        </Text>

        <Controller
          control={control}
          name="plan_type"
          render={({ field: { onChange, value } }) => (
            <Select label="Plan" options={planOptions} value={value} onChange={onChange} error={errors.plan_type?.message} />
          )}
        />

        <Controller
          control={control}
          name="billing_cycle"
          render={({ field: { onChange, value } }) => (
            <Select label="Billing cycle" options={cycleOptions} value={value} onChange={onChange} error={errors.billing_cycle?.message} />
          )}
        />

        <Controller
          control={control}
          name="card_holder_name"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Card holder name" placeholder="Name on card" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.card_holder_name?.message} />
          )}
        />

        <Controller
          control={control}
          name="card_number"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Card number"
              placeholder="1234 5678 9012 3456"
              keyboardType="number-pad"
              maxLength={19}
              value={value}
              onChangeText={(text) => onChange(text.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim())}
              onBlur={onBlur}
              error={errors.card_number?.message}
            />
          )}
        />

        <View style={styles.row}>
          <Controller
            control={control}
            name="card_expiry"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Expiry"
                placeholder="MM/YY"
                keyboardType="number-pad"
                maxLength={5}
                value={value}
                onChangeText={(text) => {
                  const cleaned = text.replace(/\D/g, '').slice(0, 4);
                  const formatted = cleaned.length > 2 ? `${cleaned.slice(0, 2)}/${cleaned.slice(2)}` : cleaned;
                  onChange(formatted);
                }}
                onBlur={onBlur}
                error={errors.card_expiry?.message}
                containerStyle={styles.half}
              />
            )}
          />

          <Controller
            control={control}
            name="card_cvv"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="CVV"
                placeholder="123"
                keyboardType="number-pad"
                maxLength={3}
                secureTextEntry
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.card_cvv?.message}
                containerStyle={styles.half}
              />
            )}
          />
        </View>

        <Button label="Create clinic" onPress={handleSubmit(onSubmit)} loading={isLoading} size="lg" style={{ marginTop: 8 }} />

        <Button label="Already have an account? Sign in" variant="ghost" onPress={() => router.replace('/login')} disabled={isLoading} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 6,
    marginTop: 24,
    marginBottom: 24,
  },
  form: {
    gap: 14,
    paddingBottom: 40,
  },
  section: {
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
});
