import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type { Patient, PublicClinic } from '@/types/models';

export interface PublicRegistrationInput {
  clinic_id: number | string;
  doctor_id: number | string;
  name: string;
  date_of_birth: string;
  age?: number | string;
  gender?: string;
  phone: string;
  email?: string;
  address?: string;
  consent_given: boolean;
  appointment_date?: string;
}

export const publicApi = {
  clinic: (clinicId: number | string) =>
    request<ApiResponse<PublicClinic & { doctors?: Array<Record<string, unknown>> }>>({
      url: `/clinic/public/${clinicId}`,
      method: 'GET',
    }),

  register: (input: PublicRegistrationInput) =>
    request<ApiResponse<Patient>>({
      url: '/patient/public/create',
      method: 'POST',
      data: input,
    }),
};