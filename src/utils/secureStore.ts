
/**
 * Platform-aware token storage.
 *
 * Android/iOS: expo-secure-store
 * Web: localStorage (for browser testing)
 */

import * as SecureStoreModule from 'expo-secure-store'
import { Platform } from 'react-native'

const ACCESS_TOKEN_KEY = 'pennywise.accessToken'
const REFRESH_TOKEN_KEY = 'pennywise.refreshToken'
const AUTH_USER_KEY = 'pennywise.authUser'

const isWeb = Platform.OS === 'web'

const getItem = async (key: string): Promise<string | null> => {
  if (isWeb) {
    return typeof localStorage !== 'undefined'
      ? localStorage.getItem(key)
      : null
  }

  return SecureStoreModule.getItemAsync(key)
}

const setItem = async (key: string, value: string): Promise<void> => {
  if (isWeb) {
    localStorage.setItem(key, value)
    return
  }

  await SecureStoreModule.setItemAsync(key, value)
}

const deleteItem = async (key: string): Promise<void> => {
  if (isWeb) {
    localStorage.removeItem(key)
    return
  }

  await SecureStoreModule.deleteItemAsync(key)
}

export const SecureStore = {
  getItem,
  setItem,
  deleteItem,

  getAccessToken: () => getItem(ACCESS_TOKEN_KEY),
  setAccessToken: (value: string) => setItem(ACCESS_TOKEN_KEY, value),
  deleteAccessToken: () => deleteItem(ACCESS_TOKEN_KEY),

  getRefreshToken: () => getItem(REFRESH_TOKEN_KEY),
  setRefreshToken: (value: string) => setItem(REFRESH_TOKEN_KEY, value),
  deleteRefreshToken: () => deleteItem(REFRESH_TOKEN_KEY),
  getAuthUser: () => getItem(AUTH_USER_KEY),
  setAuthUser: (value: string) => setItem(AUTH_USER_KEY, value),
  deleteAuthUser: () => deleteItem(AUTH_USER_KEY),
}
