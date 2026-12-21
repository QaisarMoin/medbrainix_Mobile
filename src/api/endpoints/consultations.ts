import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type {
  Consultation,
  ConsultationListData,
  PrescriptionUploadResult,
  SaveConsultationInput,
} from '@/types/models';

export interface ConsultationListParams {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
}

export interface UploadFile {
  uri: string;
  name: string;
  type: string;
}

export const consultationApi = {
  save: (input: SaveConsultationInput) =>
    request<ApiResponse<Consultation & { no_changes?: boolean; updated?: boolean }>>({
      url: '/consultation/save',
      method: 'POST',
      data: input,
    }),

  byPatient: (patientId: number | string, params: ConsultationListParams = {}) =>
    request<ApiResponse<ConsultationListData>>({
      url: `/consultation/${patientId}`,
      method: 'GET',
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 10,
        ...(params.startDate ? { startDate: params.startDate } : {}),
        ...(params.endDate ? { endDate: params.endDate } : {}),
      },
    }),

  latest: (patientId: number | string) =>
    request<ApiResponse<Consultation>>({
      url: `/consultation/${patientId}/latest`,
      method: 'GET',
    }),

  detail: (consultationId: number | string) =>
    request<ApiResponse<Consultation>>({
      url: `/consultation/detail/${consultationId}`,
      method: 'GET',
    }),

  uploadPrescription: (patientId: number | string, file: UploadFile) => {
    const form = new FormData();
    form.append('prescription', file as unknown as Blob);
    form.append('patientId', String(patientId));
    return request<ApiResponse<PrescriptionUploadResult>>({
      url: '/consultation/upload-prescription',
      method: 'POST',
      data: form,
    });
  },
};