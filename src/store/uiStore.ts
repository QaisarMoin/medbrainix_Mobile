import { create } from 'zustand';

type ThemePreference = 'system' | 'light' | 'dark';

interface UiState {
  themePreference: ThemePreference;
  doctorsOnlyMine: boolean;
  setThemePreference: (value: ThemePreference) => void;
  setDoctorsOnlyMine: (value: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  themePreference: 'system',
  doctorsOnlyMine: true,
  setThemePreference: (themePreference) => set({ themePreference }),
  setDoctorsOnlyMine: (doctorsOnlyMine) => set({ doctorsOnlyMine }),
}));