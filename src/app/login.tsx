import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Mail, Lock } from 'lucide-react-native';
import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { StyleSheet, View, Keyboard } from 'react-native';

import { Screen, Text, Input, Button } from '@/components/ui';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/authStore';
import { loginSchema, type LoginValues } from '@/utils/validation';
import { toast } from '@/components/feedback/toastStore';

export default function LoginScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const login = useAuthStore((state) => state.login);
  const [isLoading, setIsLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginValues) => {
    Keyboard.dismiss();
    setIsLoading(true);
    try {
      await login(values);
      router.replace('/home');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login failed. Please try again.';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Screen scroll keyboard padded>
      <View style={styles.header}>
        <View style={[styles.mark, { backgroundColor: colors.primary }]}>
          <Text variant="h2" color={colors.textInverse} weight="extraBold">
            M
          </Text>
        </View>
        <Text variant="h1" align="center">
          Welcome back
        </Text>
        <Text variant="body" color={colors.textMuted} align="center">
          Sign in to your MedBrainix clinic
        </Text>
      </View>

      <View style={styles.form}>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Email"
              placeholder="doctor@clinic.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              leftIcon={<Mail size={18} color={colors.textMuted} />}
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
            <Input
              label="Password"
              placeholder="Enter your password"
              secureTextEntry
              autoCapitalize="none"
              leftIcon={<Lock size={18} color={colors.textMuted} />}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
            />
          )}
        />

        <Button
          label="Sign in"
          onPress={handleSubmit(onSubmit)}
          loading={isLoading}
          size="lg"
          style={{ marginTop: 8 }}
        />

        <Button
          label="Create a new clinic"
          variant="ghost"
          onPress={() => router.push('/signup')}
          disabled={isLoading}
        />
      </View>

      <Text variant="caption" color={colors.textMuted} align="center" style={styles.footnote}>
        By signing in, you agree to the clinic terms of use.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: 8,
    marginTop: 40,
    marginBottom: 32,
  },
  mark: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  form: {
    gap: 16,
  },
  footnote: {
    marginTop: 'auto',
    paddingVertical: 24,
  },
});
