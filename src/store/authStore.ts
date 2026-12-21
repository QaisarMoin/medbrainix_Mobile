import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { authApi, type LoginInput, type RegisterInput } from '@/api/endpoints/auth';
import { setAccessToken, resetUnauthorizedGuard } from '@/api/session';
import { secureStorage } from '@/utils/secureStorage';
import type { ModuleKey, Role } from '@/types/api';
import type { User } from '@/types/models';

const TOKEN_KEY = 'medbrainix.auth.token';
const USER_KEY = 'medbrainix.auth.user';

const DEFAULT_MODULES: Record<Role, ModuleKey[]> = {
  receptionist: ['new_consultation', 'patient_records'],
  admin: [
    'new_consultation',
    'doctor_assistant',
    'register_doctor',
    'register_receptionist',
    'patient_records',
  ],
  doctor: [
    'new_consultation',
    'doctor_assistant',
    'register_receptionist',
    'patient_records',
  ],
};

export const modulesForUser = (user: User | null): ModuleKey[] => {
  if (!user) return [];
  if (Array.isArray(user.modules) && user.modules.length > 0) return user.modules;
  return DEFAULT_MODULES[user.role] ?? DEFAULT_MODULES.doctor;
};

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  token: string | null;
  user: User | null;
  error: string | null;
  hydrate: () => Promise<void>;
  login: (input: LoginInput) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: (options?: { remote?: boolean }) => Promise<void>;
  refreshProfile: () => Promise<User | null>;
  setUser: (user: User) => void;
  clearError: () => void;
  handleUnauthorized: () => Promise<void>;
  can: (module: ModuleKey) => boolean;
}

const persistUser = async (user: User | null) => {
  if (user) {
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    await AsyncStorage.removeItem(USER_KEY);
  }
};

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'loading',
  token: null,
  user: null,
  error: null,

  hydrate: async () => {
    try {
      const [token, rawUser] = await Promise.all([
        secureStorage.get(TOKEN_KEY),
        AsyncStorage.getItem(USER_KEY),
      ]);

      if (!token) {
        set({ status: 'unauthenticated', token: null, user: null });
        return;
      }

      let user: User | null = null;
      if (rawUser) {
        try {
          user = JSON.parse(rawUser) as User;
        } catch {
          user = null;
        }
      }

      setAccessToken(token);
      resetUnauthorizedGuard();
      set({ token, user });

      if (user) {
        set({ status: 'authenticated' });
        void get().refreshProfile();
        return;
      }

      const fresh = await get().refreshProfile();
      if (!fresh) {
        setAccessToken(null);
        await secureStorage.remove(TOKEN_KEY);
        set({ status: 'unauthenticated', token: null, user: null });
      }
    } catch {
      set({ status: 'unauthenticated', token: null, user: null });
    }
  },

  login: async (input) => {
    set({ error: null });
    const response = await authApi.login(input);
    const { user, token } = response.data;
    setAccessToken(token);
    resetUnauthorizedGuard();
    await secureStorage.set(TOKEN_KEY, token);
    await persistUser(user);
    set({ status: 'authenticated', token, user, error: null });
    return user;
  },

  register: async (input) => {
    set({ error: null });
    const response = await authApi.register(input);
    const { user, token } = response.data;
    setAccessToken(token);
    resetUnauthorizedGuard();
    await secureStorage.set(TOKEN_KEY, token);
    await persistUser(user);
    set({ status: 'authenticated', token, user, error: null });
    return user;
  },

  logout: async ({ remote = true } = {}) => {
    if (remote) {
      try {
        await authApi.logout();
      } catch {
        // Local session is cleared regardless of the server response.
      }
    }
    setAccessToken(null);
    resetUnauthorizedGuard();
    await Promise.all([secureStorage.remove(TOKEN_KEY), persistUser(null)]);
    set({ status: 'unauthenticated', token: null, user: null });
  },

  refreshProfile: async () => {
    try {
      const response = await authApi.profile();
      const user = response.data;
      await persistUser(user);
      set({ user, status: 'authenticated' });
      return user;
    } catch {
      return null;
    }
  },

  setUser: (user) => {
    void persistUser(user);
    set({ user });
  },

  clearError: () => set({ error: null }),

  handleUnauthorized: async () => {
    setAccessToken(null);
    await Promise.all([secureStorage.remove(TOKEN_KEY), persistUser(null)]);
    set({ status: 'unauthenticated', token: null, user: null });
  },

  can: (module) => modulesForUser(get().user).includes(module),
}));