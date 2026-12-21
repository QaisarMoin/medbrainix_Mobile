import type {
  Gender,
  ModuleKey,
  Pagination,
  PatientStatus,
  QueueStatus,
  Role,
  VisitType,
} from './api';

export interface ClinicInfo {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  logo_url?: string | null;
  header_image_url?: string | null;
  footer_image_url?: string | null;
  watermark_image_url?: string | null;
  signature_url?: string | null;
  prescription_template?: string | null;
  plan_type?: 'single' | 'multiple' | string | null;
  subscription_status?: string | null;
  subscription_plan?: string | null;
  billing_cycle?: string | null;
  trial_ends_at?: string | null;
  current_period_end?: string | null;
  auto_renew?: boolean | number | null;
  extra_doctors?: number | null;
  [key: string]: unknown;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  clinic_id: number;
  organization_name?: string | null;
  profile_picture?: string | null;
  modules?: ModuleKey[];
  designation?: string | null;
  degrees?: string[] | string | null;
  signature?: string | null;
  clinic_info?: ClinicInfo | null;
  [key: string]: unknown;
}

export interface AuthPayload {
  user: User;
  token: string;
  expiresIn?: string;
}

export interface Vitals {
  bp?: string;
  pulse_rate?: string;
  temperature?: string;
  spo2?: string;
  sugar?: string;
  weight?: string;
}

export interface PatientReport {
  id: string;
  name: string;
  path: string;
  type: 'pdf' | 'image' | string;
  mimeType?: string;
  size?: number;
  page_count?: number;
  uploaded_at?: string;
}

export interface Patient {
  id: number;
  name: string;
  phone?: string | null;
  email?: string | null;
  age?: number | string | null;
  gender?: Gender | string | null;
  address?: string | null;
  chief_complaint?: string | null;
  doctor_id?: number | null;
  doctor_name?: string | null;
  clinic_id?: number | null;
  status: PatientStatus | string;
  queue_status?: QueueStatus | string | null;
  queue_position?: number | null;
  consultation_fees?: number | string | null;
  visit_type?: VisitType | string | null;
  consent_given?: boolean | number | null;
  source?: string | null;
  vitals?: Vitals | null;
  reports?: PatientReport[];
  created_at: string;
  updated_at?: string | null;
  queue_entered_at?: string | null;
  last_visit?: string | null;
  [key: string]: unknown;
}

export type Timing = 'morning' | 'afternoon' | 'evening' | 'night';
export type FoodRelation = 'beforeFood' | 'afterFood' | 'withFood' | 'noRelation';
export type TestCategory = 'blood' | 'imaging' | 'laboratory' | 'cardiac' | 'other';
export type Urgency = 'routine' | 'urgent' | 'stat';

export interface Medication {
  id: string | number;
  name: string;
  dosage?: string;
  timing?: Timing[];
  foodRelation?: FoodRelation;
  duration?: string;
  instructions?: string;
  status?: 'ACTIVE' | 'CANCELLED' | string;
}

export interface TestRecommendation {
  id: string | number;
  name: string;
  category?: TestCategory | string;
  urgency?: Urgency | string;
  instructions?: string;
  status?: 'ACTIVE' | 'CANCELLED' | string;
}

export interface DoctorAdviceItem {
  id: string | number;
  text: string;
  status?: 'ACTIVE' | 'CANCELLED' | string;
}

export interface AiAnalysis {
  diagnosis?: { provisional?: string; notes?: string };
  testsRecommended?: TestRecommendation[];
  medications?: Medication[];
  doctorAdvice?: DoctorAdviceItem[];
  followUp?: { afterDays?: number; instructions?: string };
  [key: string]: unknown;
}

export interface Consultation {
  id: number;
  patient_id: number;
  appointment_date?: string;
  created_at: string;
  updated_at?: string;
  diagnosis_provisional?: string | null;
  diagnosis_notes?: string | null;
  medications?: Medication[] | null;
  tests_recommended?: TestRecommendation[] | null;
  doctor_advice?: DoctorAdviceItem[] | string | null;
  follow_up_days?: number | null;
  follow_up_instructions?: string | null;
  follow_up_status?: string | null;
  voice_transcript?: string | null;
  ai_analysis?: AiAnalysis | null;
  vitals?: Vitals | null;
  reports?: PatientReport[];
  chief_complaint?: string | null;
  status?: string | null;
  patient_name?: string | null;
  doctor_name?: string | null;
  [key: string]: unknown;
}

export interface ConsultationListData {
  consultations: Consultation[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage?: number;
  };
}

export interface SaveConsultationInput {
  patientId: number;
  doctorId?: number;
  chiefComplaint?: string;
  voiceTranscript?: string;
  vitals?: Vitals;
  diagnosisProvisional: string;
  diagnosisNotes?: string;
  testsRecommended?: TestRecommendation[];
  medications?: Medication[];
  doctorAdvice?: DoctorAdviceItem[];
  followUpDays?: number;
  followUpInstructions?: string;
  aiAnalysis?: AiAnalysis | null;
}

export interface StaffMember {
  id: number;
  name: string;
  email: string;
  role: Role;
  status: 'active' | 'inactive' | string;
  billing_status?: string | null;
  profile_picture?: string | null;
  designation?: string | null;
  created_at?: string;
}

export interface PatientListData {
  patients: Patient[];
  pagination: Pagination;
  stats?: {
    total?: number;
    waiting?: number;
    completed?: number;
    total_today?: number;
  };
}

export interface QueueItem {
  id: number;
  name: string;
  age?: number | string | null;
  gender?: string | null;
  phone?: string | null;
  status: QueueStatus | string;
  queue_position?: number | null;
  doctor_id?: number | null;
  doctor_name?: string | null;
  chief_complaint?: string | null;
  created_at?: string;
  queue_entered_at?: string | null;
}

export interface DashboardStats {
  patients: {
    total: number;
    today: number;
    male?: number;
    female?: number;
    other?: number;
  };
  consultations: {
    total: number;
    todayAll: number;
    todayMe: number;
    monthlyAll: number;
    monthlyMe: number;
    yearlyAll: number;
    yearlyMe: number;
  };
  staff: { total: number; active: number; inactive: number };
  chart: {
    monthly: Array<{ name: string; value: number }>;
    weekly: Array<{ name: string; value: number }>;
    rawRevenueChart?: unknown;
    rawDailyRevenueChart?: unknown;
    rawRegistrationChart?: unknown;
    rawDailyRegistrationChart?: unknown;
  };
  revenue: {
    todayAll: number;
    todayMe: number;
    monthlyAll: number;
    monthlyMe: number;
    yearlyAll: number;
    yearlyMe: number;
    fees?: number;
  };
  registrations: {
    todayAll: number;
    todayMe: number;
    monthlyAll: number;
    monthlyMe: number;
    yearlyAll: number;
    yearlyMe: number;
  };
}

export interface CatalogItem {
  id: number;
  name: string;
  category?: string | null;
  type?: string | null;
  instructions?: string | null;
  dosage?: string | null;
  created_at?: string;
}

export interface DoctorProfile {
  id: number;
  name: string;
  email: string;
  role: Role;
  organization_name?: string | null;
  created_at?: string;
  designation?: string | null;
  degrees?: string[];
  signature?: string | null;
}

export interface SubscriptionPlan {
  name?: string;
  price?: number;
  monthlyPrice?: number;
  yearlyPrice?: number;
  maxDoctors?: number;
  features?: string[];
  [key: string]: unknown;
}

export interface CurrentSubscription {
  plan?: string | null;
  status?: string | null;
  billingCycle?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  extraDoctors?: number | null;
  lastPaymentAmount?: number | null;
  lastPaymentDate?: string | null;
  maxSlots?: number | null;
  currentDoctorCount?: number | null;
  autoRenew?: boolean;
  cardHolderName?: string | null;
  cardNumberMasked?: string | null;
  cardExpiry?: string | null;
  targetPlanType?: string | null;
  targetBillingCycle?: string | null;
  [key: string]: unknown;
}

export interface Invoice {
  id: number;
  invoice_number?: string | null;
  amount: number;
  amount_paid?: number | string | null;
  status: string;
  created_at: string;
  due_date?: string | null;
  url?: string | null;
  description?: string | null;
  plan?: string | null;
  type?: string | null;
  payment_id?: string | null;
  payment_method?: string | null;
  payment_email?: string | null;
  payment_contact?: string | null;
  [key: string]: unknown;
}

export interface PublicClinic {
  id: number;
  name: string;
  phone?: string | null;
  address?: string | null;
  logo_url?: string | null;
  [key: string]: unknown;
}

export interface ClinicQueueScreenData {
  clinic?: { id: number; name: string; logo_url?: string | null };
  doctors?: Array<{
    id: number;
    name: string;
    queue?: QueueItem[];
    current?: QueueItem | null;
  }>;
  queue?: QueueItem[];
  [key: string]: unknown;
}

export interface VerifyPatientResult {
  patient_id: number;
  patient_name: string;
  clinic_id: number;
  doctor_id?: number | null;
  queue_position?: number | null;
  status?: QueueStatus | string;
  doctor_name?: string | null;
}

export interface AiExtractionInput {
  text: string;
  language: 'en' | 'hindi';
}

export interface PrescriptionUploadResult {
  filename: string;
  url: string;
}
