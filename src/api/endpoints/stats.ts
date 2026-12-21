import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type { DashboardStats } from '@/types/models';

export const statsApi = {
  dashboard: () =>
    request<ApiResponse<DashboardStats>>({
      url: '/stat/dashboard',
      method: 'GET',
      headers: { 'X-No-Retry': true },
    }),
};