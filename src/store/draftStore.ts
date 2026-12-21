import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type {
  DoctorAdviceItem,
  Medication,
  TestRecommendation,
} from '@/types/models';

export interface ConsultationDraft {
  diagnosisProvisional: string;
  diagnosisNotes: string;
  medications: Medication[];
  testsRecommended: TestRecommendation[];
  doctorAdvice: DoctorAdviceItem[];
  followUpDays: number;
  followUpInstructions: string;
  transcript: string;
  updatedAt: number;
}

interface DraftState {
  drafts: Record<string, ConsultationDraft>;
  saveDraft: (patientId: string | number, draft: Partial<ConsultationDraft>) => void;
  getDraft: (patientId: string | number) => ConsultationDraft | null;
  clearDraft: (patientId: string | number) => void;
}

const emptyDraft: ConsultationDraft = {
  diagnosisProvisional: '',
  diagnosisNotes: '',
  medications: [],
  testsRecommended: [],
  doctorAdvice: [],
  followUpDays: 7,
  followUpInstructions: '',
  transcript: '',
  updatedAt: 0,
};

export const useDraftStore = create<DraftState>()(
  persist(
    (set, get) => ({
      drafts: {},
      saveDraft: (patientId, draft) => {
        const key = String(patientId);
        const existing = get().drafts[key] ?? emptyDraft;
        set({
          drafts: {
            ...get().drafts,
            [key]: { ...existing, ...draft, updatedAt: Date.now() },
          },
        });
      },
      getDraft: (patientId) => get().drafts[String(patientId)] ?? null,
      clearDraft: (patientId) => {
        const next = { ...get().drafts };
        delete next[String(patientId)];
        set({ drafts: next });
      },
    }),
    {
      name: 'medbrainix.consultation-drafts',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);