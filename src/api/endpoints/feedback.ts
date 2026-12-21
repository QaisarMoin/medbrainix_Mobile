import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
export const feedbackApi = {
  submit: (input: { rating?: number; category?: string; message: string }) => request<ApiResponse<null>>({ url: '/feedback', method: 'POST', data: input }),
};
