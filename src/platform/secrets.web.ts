// Web build is only used for previews, screenshots and layout tests. It is not a product surface.
import { MemorySecretStore, type SecretStore } from '../core';

const mem = new MemorySecretStore();
export const secretStore: SecretStore = mem;

let quick: string | null = null;
export const quickUnlock = {
  async isOn() {
    return quick !== null;
  },
  async enable(masterHex: string) {
    quick = masterHex;
  },
  async read() {
    return quick;
  },
  async disable() {
    quick = null;
  },
};
