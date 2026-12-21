import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';

export interface WhatsAppBirthdayPatient { id: number; name: string; phone: string; [key: string]: unknown }
export const whatsappApi = {
  status: () => request<ApiResponse<{ configured: boolean }>>({ url: '/whatsapp/status', method: 'GET' }),
  sendTest: (test_phone: string) => request<ApiResponse<unknown>>({ url: '/whatsapp/test', method: 'POST', data: { test_phone } }),
  birthdayPatients: () => request<ApiResponse<WhatsAppBirthdayPatient[]>>({ url: '/whatsapp/birthday-wishes-today', method: 'GET' }),
  sendBirthdayWishes: () => request<ApiResponse<{ sent: number; skipped: number; failed: number }>>({ url: '/whatsapp/test-birthday-wishes', method: 'POST' }),
};
