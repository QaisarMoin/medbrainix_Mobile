export const queryKeys = {
  me: ['me'] as const,
  dashboard: ['dashboard'] as const,
  patients: (filters: Record<string, unknown>) => ['patients', filters] as const,
  patientsAdmin: (filters: Record<string, unknown>) => ['patients-admin', filters] as const,
  patient: (id: number | string) => ['patient', String(id)] as const,
  consultations: (patientId: number | string, page: number) =>
    ['consultations', String(patientId), page] as const,
  consultation: (id: number | string) => ['consultation', String(id)] as const,
  latestConsultation: (patientId: number | string) =>
    ['consultation-latest', String(patientId)] as const,
  queue: (clinicId?: number | string | null, doctorId?: number | string | null) =>
    ['queue', String(clinicId ?? 'none'), String(doctorId ?? 'all')] as const,
  clinicScreen: (clinicId: number | string) => ['clinic-screen', String(clinicId)] as const,
  staff: (role: 'doctors' | 'receptionists') => ['staff', role] as const,
  catalog: (kind: 'medicines' | 'tests') => ['catalog', kind] as const,
  clinic: ['clinic'] as const,
  publicClinic: (id: number | string) => ['public-clinic', String(id)] as const,
  doctorProfile: ['doctor-profile'] as const,
  subscription: ['subscription'] as const,
  plans: ['subscription-plans'] as const,
  invoices: ['invoices'] as const,
};