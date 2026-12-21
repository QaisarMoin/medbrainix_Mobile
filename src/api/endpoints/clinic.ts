import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type { ClinicInfo, Invoice, PublicClinic } from '@/types/models';

export interface ClinicUpdateInput {
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  website?: string;
  opening_time?: string;
  closing_time?: string;
  working_days?: string;
  appointment_duration?: number | string;
  consultation_fees?: number | string;
  prescription_template?: string;
  sidebar_heading?: string;
  sidebar_points?: string;
  primary_color?: string;
  secondary_color?: string;
  preprinted_sidebar_position?: string;
  preprinted_header_height?: number | string;
  preprinted_footer_height?: number | string;
  logo?: { uri: string; name: string; type: string };
  header_image?: { uri: string; name: string; type: string };
  footer_image?: { uri: string; name: string; type: string };
  watermark_image?: { uri: string; name: string; type: string };
}

const toFormData = (input: ClinicUpdateInput) => {
  const form = new FormData();
  Object.entries(input).forEach(([key, value]) => {
    if (!value) return;
    if (typeof value === 'object') {
      form.append(key, value as unknown as Blob);
    } else {
      form.append(key, String(value));
    }
  });
  return form;
};

export const clinicApi = {
  get: () =>
    request<ApiResponse<ClinicInfo>>({
      url: '/clinic',
      method: 'GET',
    }),

  update: (input: ClinicUpdateInput) =>
    request<ApiResponse<ClinicInfo>>({
      url: '/clinic',
      method: 'PUT',
      data: toFormData(input),
    }),

  public: (clinicId: number | string) =>
    request<ApiResponse<PublicClinic & { doctors?: Array<Record<string, unknown>> }>>({
      url: `/clinic/public/${clinicId}`,
      method: 'GET',
    }),

  subscriptionHistory: () =>
    request<ApiResponse<Invoice[]>>({
      url: '/clinic/subscription-history',
      method: 'GET',
    }),
};
