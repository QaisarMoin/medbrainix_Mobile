import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type { DoctorProfile } from '@/types/models';

export interface DoctorProfileInput {
  name?: string;
  designation?: string;
  degrees?: string[];
  signature?: { uri: string; name: string; type: string };
}

const toFormData = (input: DoctorProfileInput) => {
  const form = new FormData();
  if (input.name !== undefined) form.append('name', input.name);
  if (input.designation !== undefined) form.append('designation', input.designation);
  if (input.degrees) form.append('degrees', JSON.stringify(input.degrees));
  if (input.signature) form.append('signature', input.signature as unknown as Blob);
  return form;
};

export const doctorProfileApi = {
  get: () =>
    request<ApiResponse<DoctorProfile>>({
      url: '/doctor-profile',
      method: 'GET',
    }),

  update: (input: DoctorProfileInput) =>
    request<ApiResponse<DoctorProfile>>({
      url: '/doctor-profile',
      method: 'PUT',
      data: toFormData(input),
    }),
};
