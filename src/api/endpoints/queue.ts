import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type {
  ClinicQueueScreenData,
  QueueItem,
  VerifyPatientResult,
} from '@/types/models';

export const queueApi = {
  verify: (phone: string) =>
    request<ApiResponse<VerifyPatientResult>>({
      url: '/queue/verify',
      method: 'POST',
      data: { phone },
    }),

  today: (clinicId: number | string, doctorId?: number | string | null) =>
    request<ApiResponse<{ queue: QueueItem[]; total: number }>>({
      url: `/queue/${clinicId}`,
      method: 'GET',
      headers: { 'X-No-Retry': true },
      params: doctorId ? { doctor_id: doctorId } : undefined,
    }),

  clinicScreen: (clinicId: number | string) =>
    request<ApiResponse<ClinicQueueScreenData>>({
      url: `/queue/clinic-screen/${clinicId}`,
      method: 'GET',
    }),

  updateStatus: (patientId: number | string, status: string) =>
    request<ApiResponse<{ changed: boolean } & Record<string, unknown>>>({
      url: `/queue/${patientId}/status`,
      method: 'PATCH',
      data: { status },
    }),
};