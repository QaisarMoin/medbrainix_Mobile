import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type { AuthPayload, StaffMember, User } from '@/types/models';

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: 'admin';
  clinic_name: string;
  clinic_phone: string;
  clinic_address?: string;
  target_plan_type: 'single' | 'multiple';
  target_billing_cycle: 'monthly' | 'yearly';
  card_holder_name?: string;
  card_number?: string;
  card_expiry?: string;
  card_cvv?: string;
  contact_method?: string;
}

export const authApi = {
  login: (input: LoginInput) =>
    request<ApiResponse<AuthPayload>>({
      url: '/auth/login',
      method: 'POST',
      data: input,
    }),

  register: (input: RegisterInput) =>
    request<ApiResponse<AuthPayload>>({
      url: '/auth/register',
      method: 'POST',
      data: input,
    }),

  profile: () =>
    request<ApiResponse<User>>({
      url: '/auth/profile',
      method: 'GET',
    }),

  logout: () =>
    request<ApiResponse<null>>({
      url: '/auth/logout',
      method: 'POST',
    }),

  completeTutorial: () =>
    request<ApiResponse<unknown>>({
      url: '/auth/complete-tutorial',
      method: 'POST',
    }),

  acceptConsultation: () =>
    request<ApiResponse<unknown>>({
      url: '/auth/accept-consultation',
      method: 'POST',
    }),

  staff: () =>
    request<ApiResponse<{ staff: StaffMember[] }>>({
      url: '/auth/staff',
      method: 'GET',
    }),
};