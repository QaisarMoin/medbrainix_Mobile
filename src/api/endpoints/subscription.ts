import { request } from '@/api/client';
import type { ApiResponse } from '@/types/api';
import type { CurrentSubscription, SubscriptionPlan } from '@/types/models';

export interface UpgradeCost {
  amount?: number;
  proration?: number;
  remaining?: number;
  message?: string;
  [key: string]: unknown;
}

export interface RenewalCost {
  amount?: number;
  dueDate?: string;
  plan?: string;
  [key: string]: unknown;
}

export const subscriptionApi = {
  current: () =>
    request<ApiResponse<CurrentSubscription>>({
      url: '/subscription/current',
      method: 'GET',
    }),

  plans: () =>
    request<ApiResponse<Record<string, SubscriptionPlan>>>({
      url: '/subscription/plans',
      method: 'GET',
    }),

  calculateUpgrade: (newPlan: string) =>
    request<ApiResponse<UpgradeCost>>({
      url: '/subscription/calculate-upgrade',
      method: 'POST',
      data: { newPlan },
    }),

  processUpgrade: (newPlan: string) =>
    request<ApiResponse<Record<string, unknown>>>({
      url: '/subscription/process-upgrade',
      method: 'POST',
      data: { newPlan },
    }),

  addDoctor: (count = 1) =>
    request<ApiResponse<Record<string, unknown>>>({
      url: '/subscription/add-doctor',
      method: 'POST',
      data: { count },
    }),

  calculateRenewal: () =>
    request<ApiResponse<RenewalCost>>({
      url: '/subscription/calculate-renewal',
      method: 'POST',
    }),

  processRenewal: () =>
    request<ApiResponse<Record<string, unknown>>>({
      url: '/subscription/process-renewal',
      method: 'POST',
    }),

  updateAutoRenew: (autoRenew: boolean) =>
    request<ApiResponse<null>>({
      url: '/subscription/update-autorenew',
      method: 'POST',
      data: { autoRenew },
    }),

  updateCard: (input: {
    cardHolderName: string;
    cardNumber: string;
    cardExpiry: string;
    cardCvv: string;
  }) =>
    request<ApiResponse<null>>({
      url: '/subscription/update-card',
      method: 'POST',
      data: input,
    }),
};