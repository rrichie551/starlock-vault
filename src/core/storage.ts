// Where encrypted bytes live. The vault only ever hands this layer ciphertext.

export interface BlobStorage {
  read(name: string): Promise<Uint8Array | null>;
  write(name: string, data: Uint8Array): Promise<void>;
  remove(name: string): Promise<void>;
  list(): Promise<string[]>;
}

/** Holds small device secrets (salt, pepper, settings). Backed by Keychain/Keystore on phones. */
export interface SecretStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export class MemoryBlobStorage implements BlobStorage {
  blobs = new Map<string, Uint8Array>();
  async read(name: string) {
    const b = this.blobs.get(name);
    return b ? new Uint8Array(b) : null;
  }
  async write(name: string, data: Uint8Array) {
    this.blobs.set(name, new Uint8Array(data));
  }
  async remove(name: string) {
    this.blobs.delete(name);
  }
  async list() {
    return [...this.blobs.keys()];
  }
}

export class MemorySecretStore implements SecretStore {
  values = new Map<string, string>();
  async get(key: string) {
    return this.values.get(key) ?? null;
  }
  async set(key: string, value: string) {
    this.values.set(key, value);
  }
  async remove(key: string) {
    this.values.delete(key);
  }
}

export const BLOB_NAME = /^[0-9a-f]{32}$/;
