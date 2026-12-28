export const VAULT_PBKDF2_ITERATIONS = 150000;
export const VAULT_MIN_PASSWORD_LENGTH = 6;

export interface VaultVerifierRecord {
  salt: string;
  verifier: string;
  iterations: number;
}

export interface EncryptedPayload {
  cipherText: string;
  iv: string;
}

export interface VaultSitePayload {
  title: string;
  url: string;
  addedAt: number;
}

function getWebCrypto(): Crypto {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    return globalThis.crypto;
  }
  throw new Error('Secure Web Crypto API is not available in this environment.');
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(b64, 'base64');
    const copy = new Uint8Array(new ArrayBuffer(buf.length));
    copy.set(buf);
    return copy;
  }
  const binary = atob(b64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function validateVaultPasswordPair(
  password: string,
  confirmPassword: string
): string | null {
  if (!password) return 'Enter a Personal Vault password.';
  if (password.length < VAULT_MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${VAULT_MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password !== confirmPassword) {
    return 'Password and Confirm Password do not match.';
  }
  return null;
}

export async function deriveVaultKey(
  password: string,
  saltBase64: string,
  iterations: number = VAULT_PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  const cryptoApi = getWebCrypto();
  const encoder = new TextEncoder();
  const baseKey = await cryptoApi.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );

  return cryptoApi.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: base64ToBytes(saltBase64),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function computePasswordVerifier(
  password: string,
  saltBase64: string,
  iterations: number
): Promise<string> {
  const cryptoApi = getWebCrypto();
  const encoder = new TextEncoder();
  const baseKey = await cryptoApi.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await cryptoApi.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: base64ToBytes(saltBase64),
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );
  const digest = await cryptoApi.subtle.digest('SHA-256', derivedBits);
  return bytesToBase64(new Uint8Array(digest));
}

export async function createVaultCredentials(
  password: string
): Promise<{ record: VaultVerifierRecord; key: CryptoKey }> {
  const cryptoApi = getWebCrypto();
  const saltBytes = new Uint8Array(new ArrayBuffer(16));
  cryptoApi.getRandomValues(saltBytes);
  const salt = bytesToBase64(saltBytes);
  const iterations = VAULT_PBKDF2_ITERATIONS;
  const verifier = await computePasswordVerifier(password, salt, iterations);
  const key = await deriveVaultKey(password, salt, iterations);
  return {
    record: { salt, verifier, iterations },
    key,
  };
}

export async function verifyAndUnlockVault(
  password: string,
  record: VaultVerifierRecord
): Promise<CryptoKey | null> {
  if (!password || !record.salt || !record.verifier || record.iterations < 100000) {
    return null;
  }
  const candidate = await computePasswordVerifier(
    password,
    record.salt,
    record.iterations
  );
  if (!constantTimeEqual(base64ToBytes(candidate), base64ToBytes(record.verifier))) {
    return null;
  }
  return deriveVaultKey(password, record.salt, record.iterations);
}

export async function encryptVaultPayload(
  key: CryptoKey,
  payload: VaultSitePayload
): Promise<EncryptedPayload> {
  const cryptoApi = getWebCrypto();
  const ivBytes = new Uint8Array(new ArrayBuffer(12));
  cryptoApi.getRandomValues(ivBytes);
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const encrypted = await cryptoApi.subtle.encrypt(
    { name: 'AES-GCM', iv: ivBytes },
    key,
    encoded
  );
  return {
    cipherText: bytesToBase64(new Uint8Array(encrypted)),
    iv: bytesToBase64(ivBytes),
  };
}

export async function decryptVaultPayload(
  key: CryptoKey,
  encrypted: EncryptedPayload
): Promise<VaultSitePayload | null> {
  try {
    const cryptoApi = getWebCrypto();
    const plainBuffer = await cryptoApi.subtle.decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(encrypted.iv) },
      key,
      base64ToBytes(encrypted.cipherText)
    );
    const parsed = JSON.parse(new TextDecoder().decode(plainBuffer)) as Partial<VaultSitePayload>;
    if (
      typeof parsed.title !== 'string' ||
      typeof parsed.url !== 'string' ||
      typeof parsed.addedAt !== 'number'
    ) {
      return null;
    }
    return {
      title: parsed.title,
      url: parsed.url,
      addedAt: parsed.addedAt,
    };
  } catch {
    return null;
  }
}
