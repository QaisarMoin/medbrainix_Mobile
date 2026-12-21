import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const webStore = {
  getItem: async (key: string) => {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  },
  setItem: async (key: string, value: string) => {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  },
  removeItem: async (key: string) => {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(key);
  },
};

export const secureStorage = {
  get: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') return webStore.getItem(key);
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  set: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      await webStore.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },
  remove: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      await webStore.removeItem(key);
      return;
    }
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      // Deleting a missing key is safe to ignore.
    }
  },
};