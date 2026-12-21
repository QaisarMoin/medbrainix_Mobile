import { z } from 'zod';

export const PHONE_LENGTH = 10;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const localDateString = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const isCalendarDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};

export const requiredString = (message: string) =>
  z.string().trim().min(1, message);

export const optionalText = (max: number) =>
  z.string().trim().max(max, `Keep it under ${max} characters`).optional().or(z.literal(''));

const numericString = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .superRefine((value, ctx) => {
      if (!value) return;
      const number = Number(value);
      if (!Number.isFinite(number)) {
        ctx.addIssue({ code: 'custom', message: `${label} must be a number` });
        return;
      }
      if (number < min || number > max) {
        ctx.addIssue({ code: 'custom', message: `${label} must be between ${min} and ${max}` });
      }
    });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .refine((value) => EMAIL_RE.test(value), 'Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const clinicDetailsBaseSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .refine((value) => EMAIL_RE.test(value), 'Enter a valid email address'),
  password: requiredString('Password is required'),
  confirmPassword: requiredString('Confirm your password'),
  clinic_name: z.string().trim().min(2, 'Enter the clinic name'),
  clinic_phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, 'Clinic phone must be exactly 10 digits'),
  clinic_address: optionalText(500),
});

export const clinicDetailsSchema = clinicDetailsBaseSchema.refine(
  (values) => values.password === values.confirmPassword,
  {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  }
);

export type ClinicDetailsValues = z.infer<typeof clinicDetailsSchema>;

export const billingSchema = z.object({
  plan_type: z.enum(['single', 'multiple']),
  billing_cycle: z.enum(['monthly', 'yearly']),
  card_holder_name: z.string().trim().min(2, 'Enter the card holder name'),
  card_number: z
    .string()
    .trim()
    .refine((value) => value.replace(/\D/g, '').length === 16, 'Card number must be 16 digits'),
  card_expiry: z
    .string()
    .trim()
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, 'Use MM/YY format'),
  card_cvv: z.string().trim().regex(/^\d{3}$/, 'CVV must be 3 digits'),
});

export type BillingValues = z.infer<typeof billingSchema>;

export const clinicCodeSchema = z.object({
  clinicCode: z.string().trim().min(1, 'Enter the clinic code'),
});

export const vitalsSchema = z.object({
  bp: z.string().trim().optional().or(z.literal('')).superRefine((value, ctx) => {
    if (!value) return;
    const match = value.match(/^(\d{2,3})(?:\/(\d{2,3}))?$/);
    if (!match) {
      ctx.addIssue({ code: 'custom', message: 'Use a valid BP format such as 120/80' });
      return;
    }
    const systolic = Number(match[1]);
    const diastolic = match[2] ? Number(match[2]) : undefined;
    if (systolic < 60 || systolic > 300 || (diastolic !== undefined && (diastolic < 30 || diastolic > 200 || diastolic >= systolic))) {
      ctx.addIssue({ code: 'custom', message: 'Enter a valid systolic and diastolic blood pressure' });
    }
  }),
  temperature: numericString('Temperature', 56.7, 115.7),
  sugar: numericString('Sugar', 20, 2000),
  weight: numericString('Weight', 25, 635),
  spo2: numericString('SpO2', 40, 100),
  pulse_rate: numericString('Pulse', 20, 300),
});

export type VitalsValues = z.infer<typeof vitalsSchema>;

export const patientIntakeSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    date_of_birth: z
      .string()
      .trim()
      .min(1, 'Date of birth is required')
      .refine(isCalendarDate, 'Choose a valid date of birth')
      .refine((value) => !value || value <= localDateString(new Date()), 'Date of birth cannot be in the future'),
    gender: z.enum(['male', 'female', 'other'], { message: 'Select a gender' }),
    phone: z.string().trim().regex(/^\d{10}$/, 'Phone must be exactly 10 digits'),
    email: z
      .string()
      .trim()
      .optional()
      .or(z.literal(''))
      .refine((value) => !value || EMAIL_RE.test(value), 'Enter a valid email address'),
    address: optionalText(500),
    chief_complaint: optionalText(1000),
    doctor_id: z.string().trim().min(1, 'Assign a doctor'),
    visit_type: z.enum(['new', 'revisit']),
    consultation_fees: z
      .string()
      .trim()
      .optional()
      .or(z.literal(''))
      .refine((value) => !value || Number(value) >= 0, 'Fee cannot be negative'),
    consent_given: z.boolean().optional(),
  })
  .merge(vitalsSchema);

export type PatientIntakeValues = z.infer<typeof patientIntakeSchema>;

export const consultationSchema = z.object({
  diagnosisProvisional: z
    .string()
    .trim()
    .min(1, 'Provisional diagnosis is required')
    .max(1000, 'Keep the diagnosis under 1000 characters'),
  diagnosisNotes: z
    .string()
    .trim()
    .max(2000, 'Keep notes under 2000 characters')
    .optional()
    .or(z.literal('')),
  followUpDays: z
    .number({ message: 'Follow-up days must be a number' })
    .int('Use whole days')
    .min(1, 'Minimum 1 day')
    .max(365, 'Maximum 365 days'),
  followUpInstructions: z
    .string()
    .trim()
    .max(1000, 'Keep instructions under 1000 characters')
    .optional()
    .or(z.literal('')),
});

export type ConsultationValues = z.infer<typeof consultationSchema>;

export const staffSchema = z.object({
  name: z.string().trim().min(2, 'Enter the full name'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .refine((value) => EMAIL_RE.test(value), 'Enter a valid email address'),
  password: requiredString('Password is required'),
  phone: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .refine((value) => !value || /^\d{10}$/.test(value), 'Phone must be 10 digits'),
});

export type StaffValues = z.infer<typeof staffSchema>;

export const catalogItemSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name'),
  category: z.string().trim().optional().or(z.literal('')),
  instructions: z.string().trim().optional().or(z.literal('')),
  dosage: z.string().trim().optional().or(z.literal('')),
});

export const CLINICAL_RANGES = {
  bp: { min: 60, max: 300, unit: 'mmHg' },
  temperature: { min: 56.7, max: 115.7, unit: '°F' },
  sugar: { min: 20, max: 2000, unit: 'mg/dL' },
  weight: { min: 25, max: 635, unit: 'kg' },
  spo2: { min: 40, max: 100, unit: '%' },
  pulse_rate: { min: 20, max: 300, unit: 'bpm' },
} as const;

export const isVitalInRange = (key: keyof typeof CLINICAL_RANGES, value: string): boolean => {
  const range = CLINICAL_RANGES[key];
  const number = Number(value);
  return Number.isFinite(number) && number >= range.min && number <= range.max;
};
