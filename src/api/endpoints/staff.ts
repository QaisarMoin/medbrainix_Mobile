import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type { StaffMember } from '@/types/models';

export interface StaffInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: string;
  designation?: string;
}

export const staffApi = {
  receptionists: () =>
    request<ApiResponse<{ receptionists: StaffMember[] }>>({
      url: '/staff/receptionists',
      method: 'GET',
    }),

  doctors: () =>
    request<ApiResponse<{ doctors: StaffMember[] }>>({
      url: '/staff/doctors',
      method: 'GET',
    }),

  registerReceptionist: (input: StaffInput) =>
    request<ApiResponse<{ user: StaffMember }>>({
      url: '/staff/register',
      method: 'POST',
      data: { ...input, role: 'receptionist' },
    }),

  updateReceptionist: (id: number | string, input: Partial<StaffInput>) =>
    request<ApiResponse<{ receptionist: StaffMember }>>({
      url: `/staff/${id}`,
      method: 'PUT',
      data: input,
    }),

  toggleReceptionistStatus: (id: number | string, status?: string) =>
    request<ApiResponse<{ receptionist?: StaffMember; status?: string }>>({
      url: `/staff/${id}/status`,
      method: 'PATCH',
      data: status ? { status } : {},
    }),

  deleteReceptionist: (id: number | string) =>
    request<ApiResponse<null>>({
      url: `/staff/${id}`,
      method: 'DELETE',
    }),

  registerDoctor: (input: StaffInput) =>
    request<ApiResponse<{ user: StaffMember }>>({
      url: '/staff/register/doctor',
      method: 'POST',
      data: { ...input, role: 'doctor' },
    }),

  updateDoctor: (id: number | string, input: Partial<StaffInput>) =>
    request<ApiResponse<{ doctor: StaffMember }>>({
      url: `/staff/doctor/${id}`,
      method: 'PUT',
      data: input,
    }),

  toggleDoctorStatus: (id: number | string, status?: string) =>
    request<ApiResponse<{ doctor?: StaffMember; status?: string }>>({
      url: `/staff/doctor/${id}/status`,
      method: 'PATCH',
      data: status ? { status } : {},
    }),

  reactivateDoctor: (id: number | string) =>
    request<ApiResponse<null>>({
      url: `/staff/doctor/${id}/reactivate`,
      method: 'PATCH',
    }),

  deleteDoctor: (id: number | string) =>
    request<ApiResponse<null>>({
      url: `/staff/doctor/${id}`,
      method: 'DELETE',
    }),
};