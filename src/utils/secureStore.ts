/**
 * Secure token storage wrapper around expo-secure-store.
 *
 * Centralises the storage key names so the auth context and API client agree on
 * where the access / refresh tokens live.
 */

import * as SecureStoreModule from 'expo-secure-store'

const ACCESS_TOKEN_KEY = 'pennywise.accessToken'
const REFRESH_TOKEN_KEY = 'pennywise.refreshToken'

export const SecureStore = {
  getItem: (key: string) => SecureStoreModule.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStoreModule.setItemAsync(key, value),
  deleteItem: (key: string) => SecureStoreModule.deleteItemAsync(key),

  getAccessToken: () => SecureStoreModule.getItemAsync(ACCESS_TOKEN_KEY),
  setAccessToken: (value: string) => SecureStoreModule.setItemAsync(ACCESS_TOKEN_KEY, value),
  deleteAccessToken: () => SecureStoreModule.deleteItemAsync(ACCESS_TOKEN_KEY),

  getRefreshToken: () => SecureStoreModule.getItemAsync(REFRESH_TOKEN_KEY),
  setRefreshToken: (value: string) => SecureStoreModule.setItemAsync(REFRESH_TOKEN_KEY, value),
  deleteRefreshToken: () => SecureStoreModule.deleteItemAsync(REFRESH_TOKEN_KEY),
}
