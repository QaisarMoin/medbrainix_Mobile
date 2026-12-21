import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type { CatalogItem } from '@/types/models';

export interface CatalogInput {
  name: string;
  category?: string;
  instructions?: string;
  dosage?: string;
}

export interface ClinicType { id: number; name: string; category_key?: string; category_label?: string; subtype_key?: string; subtype_label?: string; description?: string }
export interface OrderSetItem { id?: number; name: string; dosage?: string; timing?: string[]; food_relation?: string; medium_instructions?: string; duration?: string; category?: string; test_category?: string; item_type?: string }
export interface OrderSet {
  id: number; package_name: string; disease_keywords?: string; target_age_group?: 'ALL' | 'ADULT' | 'PEDIATRIC' | string;
  min_age?: number; max_age?: number; doctor_advice?: string; follow_up_days?: number;
  medicines?: OrderSetItem[]; tests?: OrderSetItem[]; days_since_review?: number; is_review_due?: boolean;
}
export type OrderSetInput = Omit<OrderSet, 'id' | 'days_since_review' | 'is_review_due'>;

export const settingsApi = {
  clinicTypes: () => request<ApiResponse<ClinicType[]>>({ url: '/clinic-settings/types', method: 'GET' }),
  selectedClinicTypes: () => request<ApiResponse<number[]>>({ url: '/clinic-settings/selected-types', method: 'GET' }),
  saveSelectedClinicTypes: (typeIds: number[]) => request<ApiResponse<number[]>>({ url: '/clinic-settings/selected-types', method: 'PUT', data: { typeIds } }),
  orderSets: () => request<ApiResponse<OrderSet[]>>({ url: '/settings/packages', method: 'GET' }),
  addOrderSet: (input: OrderSetInput) => request<ApiResponse<OrderSet>>({ url: '/settings/packages', method: 'POST', data: input }),
  updateOrderSet: (id: number, input: OrderSetInput) => request<ApiResponse<OrderSet>>({ url: `/settings/packages/${id}`, method: 'PUT', data: input }),
  verifyOrderSet: (id: number) => request<ApiResponse<OrderSet>>({ url: `/settings/packages/${id}/verify`, method: 'PUT' }),
  deleteOrderSet: (id: number) => request<ApiResponse<null>>({ url: `/settings/packages/${id}`, method: 'DELETE' }),
  medicines: () =>
    request<ApiResponse<CatalogItem[]>>({
      url: '/settings/medicines',
      method: 'GET',
    }),

  addMedicine: (input: CatalogInput) =>
    request<ApiResponse<CatalogItem>>({
      url: '/settings/medicines',
      method: 'POST',
      data: input,
    }),

  updateMedicine: (id: number | string, input: CatalogInput) =>
    request<ApiResponse<CatalogItem>>({
      url: `/settings/medicines/${id}`,
      method: 'PUT',
      data: input,
    }),

  deleteMedicine: (id: number | string) =>
    request<ApiResponse<null>>({
      url: `/settings/medicines/${id}`,
      method: 'DELETE',
    }),

  tests: () =>
    request<ApiResponse<CatalogItem[]>>({
      url: '/settings/tests',
      method: 'GET',
    }),

  addTest: (input: CatalogInput) =>
    request<ApiResponse<CatalogItem>>({
      url: '/settings/tests',
      method: 'POST',
      data: input,
    }),

  updateTest: (id: number | string, input: CatalogInput) =>
    request<ApiResponse<CatalogItem>>({
      url: `/settings/tests/${id}`,
      method: 'PUT',
      data: input,
    }),

  deleteTest: (id: number | string) =>
    request<ApiResponse<null>>({
      url: `/settings/tests/${id}`,
      method: 'DELETE',
    }),
};
