export interface ApiResponse<T> {
  success: boolean;
  timestamp?: string;
  data: T;
  message?: string;
  statusCode?: number;
}

export interface Pagination {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage?: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
}

export interface ApiErrorShape {
  success?: boolean;
  message?: string;
  statusCode?: number;
  errors?: { field: string; message: string }[] | string[];
}

export type Role = 'admin' | 'doctor' | 'receptionist';

export type Gender = 'male' | 'female' | 'other';

export type PatientStatus = 'active' | 'stable' | 'critical' | 'inactive';

export type QueueStatus = 'in' | 'in progress' | 'completed' | 'hold' | 'cancelled';

export type VisitType = 'new' | 'revisit';

export type ModuleKey =
  | 'new_consultation'
  | 'doctor_assistant'
  | 'register_doctor'
  | 'register_receptionist'
  | 'patient_records';