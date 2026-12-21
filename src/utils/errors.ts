import { AxiosError } from 'axios';

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status = 0, code?: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type ServerErrorBody = {
  message?: string;
  error?: string;
  statusCode?: number;
  errors?: Array<{ field?: string; message?: string }> | string[];
};

const FRIENDLY_BY_STATUS: Record<number, string> = {
  0: 'Cannot reach the clinic server. Check your connection and try again.',
  400: 'Some details are not valid. Please review and try again.',
  401: 'Your session has expired. Please log in again.',
  403: 'You do not have access to this action.',
  404: 'We could not find what you were looking for.',
  409: 'This record already exists.',
  413: 'The file is too large. Please upload a smaller file.',
  429: 'Too many attempts. Please wait a moment and try again.',
  500: 'The server ran into a problem. Please try again.',
  502: 'The clinic server is temporarily unavailable.',
  503: 'The clinic server is temporarily unavailable.',
};

export const toApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) return error;

  if (error instanceof AxiosError) {
    const status = error.response?.status ?? 0;
    const body = (error.response?.data ?? {}) as ServerErrorBody;
    const serverMessage =
      typeof body.message === 'string'
        ? body.message
        : typeof body.error === 'string'
          ? body.error
          : undefined;

    if (error.code === 'ECONNABORTED') {
      return new ApiError(
        'The request took too long. Please check your connection and try again.',
        0,
        'timeout',
      );
    }

    return new ApiError(
      serverMessage || FRIENDLY_BY_STATUS[status] || 'Something went wrong. Please try again.',
      status,
      error.code,
      body.errors,
    );
  }

  if (error instanceof Error) return new ApiError(error.message);
  return new ApiError('Something went wrong. Please try again.');
};

export const getErrorMessage = (error: unknown): string => toApiError(error).message;

export const fieldErrorsToMap = (error: unknown): Record<string, string> => {
  const apiError = toApiError(error);
  const map: Record<string, string> = {};
  if (Array.isArray(apiError.details)) {
    for (const item of apiError.details) {
      if (typeof item === 'string') continue;
      if (item?.field && item?.message) map[item.field] = item.message;
    }
  }
  return map;
};