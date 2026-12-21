import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import * as Crypto from 'expo-crypto';

import { notifyUnauthorized, getAccessToken } from './session';
import { ApiError, toApiError } from '@/utils/errors';

const DEFAULT_URL = 'https://medbrainix.com/api';

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || DEFAULT_URL
).replace(/\/+$/, '');

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 700;

const NEVER_RETRY = [
  '/auth/login',
  '/auth/register',
  '/patient/create',
  '/patient/public/create',
  '/patient/reports/upload',
  '/staff/register',
  '/staff/register/doctor',
  '/consultation/save',
  '/consultation/upload-prescription',
];

type RetryableConfig = AxiosRequestConfig & { __retryCount?: number };

const makeRequestId = (url?: string) => {
  const endpoint = (url || 'unknown').replace(/^\/+/, '').replace(/[/?&=-]/g, '-').slice(0, 32);
  let unique = '';
  try {
    unique = Crypto.randomUUID().slice(0, 8);
  } catch {
    unique = Math.random().toString(36).slice(2, 10);
  }
  return `req-${endpoint}-${unique}`;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (!config.headers['X-Request-ID']) {
    config.headers['X-Request-ID'] = makeRequestId(config.url);
  }
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    // Let React Native set the multipart boundary.
    delete config.headers['Content-Type'];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  async (error: AxiosError) => {
    const config = error.config as RetryableConfig | undefined;
    const status = error.response?.status;

    if (status === 401) {
      const isLogin = Boolean(config?.url?.includes('/auth/login'));
      if (!isLogin && getAccessToken()) {
        notifyUnauthorized();
      }
      return Promise.reject(toApiError(error));
    }

    const retryable =
      config &&
      !NEVER_RETRY.some((path) => config.url?.includes(path)) &&
      config.headers?.['X-No-Retry'] !== true &&
      (error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED' || !error.response || (status ?? 0) >= 500);

    const attempt = config?.__retryCount ?? 0;

    if (retryable && config && attempt < MAX_RETRIES) {
      config.__retryCount = attempt + 1;
      await wait(RETRY_DELAY_MS * 2 ** attempt);
      return api.request(config);
    }

    return Promise.reject(toApiError(error));
  },
);

/**
 * Typed helper: the response interceptor already unwraps to the server envelope
 * `{ success, data, message }`, so `request<T>()` resolves to that envelope.
 */
export const request = async <T>(config: AxiosRequestConfig): Promise<T> => {
  const response = (await api.request(config)) as unknown as T;
  return response;
};

export { ApiError };
export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;