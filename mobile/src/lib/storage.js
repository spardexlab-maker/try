// تخزين آمن للرمز على الهاتف (SecureStore) و localStorage على الويب
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const web = {
  async get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  async set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  async del(k) { try { localStorage.removeItem(k); } catch {} },
};
const native = {
  get: (k) => SecureStore.getItemAsync(k),
  set: (k, v) => SecureStore.setItemAsync(k, v),
  del: (k) => SecureStore.deleteItemAsync(k),
};
export const store = Platform.OS === 'web' ? web : native;
