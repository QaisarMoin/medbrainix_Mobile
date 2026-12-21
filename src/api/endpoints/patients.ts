import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type {
  Patient,
  PatientListData,
  PatientReport,
  Vitals,
} from '@/types/models';

export interface PatientListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  todayOnly?: boolean;
  source?: string;
}

export interface CreatePatientInput {
  name: string;
  age?: number | string;
  date_of_birth?: string;
  gender: string;
  phone?: string;
  email?: string;
  address?: string;
  chief_complaint?: string;
  doctor_id?: number | string;
  clinic_id?: number | string;
  status?: string;
  consultation_fees?: number | string;
  visit_type?: 'new' | 'revisit';
  appointment_date?: string;
  previous_visit_date?: string;
  patient_code?: string;
  isLiveVisit?: boolean;
  consent_given?: boolean;
  birth_history?: Record<string, unknown> | null;
  reports?: PatientReport[] | null;
  head_circumference_cm?: number | string | null;
  history?: string;
  allergies?: string;
  diagnosis?: string;
  diagnosis_provisional?: string;
  diagnosis_notes?: string;
  patient_clinic_type?: string;
  milestones?: string;
  development_history?: string;
  doctor_notes?: string;
  examination?: string;
  medications?: Record<string, unknown>[];
  medications_history?: string;
  tests_recommended?: Record<string, unknown>[];
  doctor_advice?: Record<string, unknown>[] | string;
  height?: string;
  bp?: string;
  temperature?: string;
  sugar?: string;
  weight?: string;
  spo2?: string;
  pulse_rate?: string;
}

export interface PublicPatientInput extends CreatePatientInput {
  clinic_id: number | string;
}

export const patientApi = {
  match: (input: { phone: string; name?: string; date_of_birth?: string }) =>
    request<ApiResponse<{
      candidates: (Patient & { patient_code?: string; isExactMatch?: boolean; isTodayActive?: boolean; last_visit?: string })[];
      exactMatch: (Patient & { patient_code?: string; isTodayActive?: boolean; last_visit?: string }) | null;
      activeTodayEntry?: Patient | null;
      hasExactMatch?: boolean;
    }>>({ url: '/patient/match', method: 'GET', params: input }),

  getAll: (params: PatientListParams = {}) =>
    request<ApiResponse<PatientListData>>({
      url: '/patient/all',
      method: 'GET',
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 10,
        ...(params.search ? { search: params.search } : {}),
        ...(params.status && params.status !== 'all' ? { status: params.status } : {}),
        ...(params.todayOnly ? { todayOnly: true } : {}),
        ...(params.source ? { source: params.source } : {}),
      },
    }),

  getAllAdmin: (params: PatientListParams = {}) =>
    request<ApiResponse<PatientListData>>({
      url: '/patient/all/admin',
      method: 'GET',
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 10,
        ...(params.search ? { search: params.search } : {}),
        ...(params.status && params.status !== 'all' ? { status: params.status } : {}),
        ...(params.todayOnly ? { todayOnly: true } : {}),
        ...(params.source ? { source: params.source } : {}),
      },
    }),

  getById: (id: number | string) =>
    request<ApiResponse<Patient>>({
      url: `/patient/get/${id}`,
      method: 'GET',
    }),

  create: (input: CreatePatientInput) =>
    request<ApiResponse<Patient>>({
      url: '/patient/create',
      method: 'POST',
      data: input,
    }),

  publicCreate: (input: PublicPatientInput) =>
    request<ApiResponse<Patient>>({
      url: '/patient/public/create',
      method: 'POST',
      data: input,
    }),

  update: (id: number | string, input: Partial<CreatePatientInput>) =>
    request<ApiResponse<Patient>>({
      url: `/patient/update/${id}`,
      method: 'PUT',
      data: input,
    }),

  updateVitals: (id: number | string, vitals: Vitals) =>
    request<ApiResponse<Patient>>({
      url: `/patient/vitals/${id}`,
      method: 'PUT',
      data: vitals,
    }),

  assignDoctor: (id: number | string, input: { to_doctor_id: number | string; reason?: string; notes?: string; priority?: string }) =>
    request<ApiResponse<unknown>>({ url: `/patient/${id}/assign-doctor`, method: 'POST', data: input }),

  transferHistory: (id: number | string) =>
    request<ApiResponse<{ id: number; from_doctor_name?: string; to_doctor_name?: string; reason?: string; notes?: string; transferred_at?: string }[]>>({ url: `/patient/${id}/transfers`, method: 'GET' }),

  updateStatus: (id: number | string, status: string) =>
    request<ApiResponse<Patient>>({
      url: `/patient/status/${id}`,
      method: 'PATCH',
      data: { status },
    }),

  remove: (id: number | string) =>
    request<ApiResponse<null>>({
      url: `/patient/delete/${id}`,
      method: 'DELETE',
    }),

  uploadReports: (patientId: number | string, files: { uri: string; name: string; type: string }[]) => {
    const form = new FormData();
    files.slice(0, 10).forEach((file) => form.append('reports', file as unknown as Blob));
    form.append('patientId', String(patientId));
    return request<ApiResponse<{ reports: import('@/types/models').PatientReport[]; warnings?: string[] }>>({
      url: '/patient/reports/upload', method: 'POST', data: form,
    });
  },

  deleteReport: (patientId: number | string, reportPath: string) =>
    request<ApiResponse<unknown>>({
      url: `/patient/${patientId}/reports`, method: 'DELETE', data: { reportPath },
    }),

  dummy: (params: PatientListParams = {}) =>
    request<ApiResponse<PatientListData>>({
      url: '/patient/dummy',
      method: 'GET',
      params,
    }),
};
