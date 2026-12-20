import * as SecureStore from 'expo-secure-store';
import type { SecretStore } from '../core';

const OPTS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export const secretStore: SecretStore = {
  get: (k) => SecureStore.getItemAsync(k, OPTS),
  set: (k, v) => SecureStore.setItemAsync(k, v, OPTS),
  remove: (k) => SecureStore.deleteItemAsync(k, OPTS),
};

const QUICK_KEY = 'starlock.quick';
const QUICK_FLAG = 'starlock.quick.on';

/** Face ID / fingerprint unlock: the vault's master key, released by the OS only after biometrics. */
export const quickUnlock = {
  async isOn() {
    return (await SecureStore.getItemAsync(QUICK_FLAG, OPTS)) === '1';
  },
  async enable(masterHex: string) {
    await SecureStore.setItemAsync(QUICK_KEY, masterHex, {
      ...OPTS,
      requireAuthentication: true,
      authenticationPrompt: 'Unlock Starlock',
    });
    await SecureStore.setItemAsync(QUICK_FLAG, '1', OPTS);
  },
  async read(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(QUICK_KEY, {
        ...OPTS,
        requireAuthentication: true,
        authenticationPrompt: 'Unlock Starlock',
      });
    } catch {
      return null;
    }
  },
  async disable() {
    await SecureStore.deleteItemAsync(QUICK_KEY, OPTS);
    await SecureStore.deleteItemAsync(QUICK_FLAG, OPTS);
  },
};
