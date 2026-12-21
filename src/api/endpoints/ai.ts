import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type { AiAnalysis, AiExtractionInput } from '@/types/models';

export const aiApi = {
  extractMedicalData: (input: AiExtractionInput) =>
    request<ApiResponse<AiAnalysis>>({
      url: '/ai/extract-medical-data',
      method: 'POST',
      data: input,
      timeout: 90000,
    }),
};