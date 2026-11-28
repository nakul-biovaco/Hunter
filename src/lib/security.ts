// Cryptographic Vault Security & Integrity Utilities for Hunter Fund Cash & Book Ledger
// Uses Web Crypto API (PBKDF2 + AES-GCM-256 + Salted SHA-256)

import type { BookEntry, VaultPinConfig } from '../types';

const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30_000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateRandomHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

async function sha256Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return bytesToHex(new Uint8Array(hashBuffer));
  }
  // Fallback deterministic hash only if WebCrypto subtle is unavailable
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < data.length; i++) {
    h1 ^= data[i];
    h1 = Math.imul(h1, 0x01000193);
    h2 = Math.imul(h2 ^ data[i], 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createVaultPinConfig(pin: string, maskByDefault = true): Promise<VaultPinConfig> {
  if (!/^\d{4,6}$/.test(pin)) {
    throw new Error('PIN must be 4 to 6 digits.');
  }
  const saltHex = generateRandomHex(16);
  const hashHex = await sha256Hex(`hunter_vault_v1:${saltHex}:${pin}`);
  return {
    enabled: true,
    saltHex,
    hashHex,
    maskByDefault,
    failedAttempts: 0,
    lockedUntilMs: 0,
    updatedAt: new Date().toISOString(),
  };
}

export async function verifyVaultPin(
  pin: string,
  config: VaultPinConfig
): Promise<{ valid: boolean; nextConfig: VaultPinConfig; lockoutRemainingSec: number }> {
  const now = Date.now();
  if (config.lockedUntilMs > now) {
    return {
      valid: false,
      nextConfig: config,
      lockoutRemainingSec: Math.ceil((config.lockedUntilMs - now) / 1000),
    };
  }

  const candidateHash = await sha256Hex(`hunter_vault_v1:${config.saltHex}:${pin}`);
  const isMatch = timingSafeEqualHex(candidateHash, config.hashHex);

  if (isMatch) {
    return {
      valid: true,
      nextConfig: {
        ...config,
        failedAttempts: 0,
        lockedUntilMs: 0,
      },
      lockoutRemainingSec: 0,
    };
  }

  const attempts = config.failedAttempts + 1;
  const shouldLock = attempts >= MAX_PIN_ATTEMPTS;
  const nextConfig: VaultPinConfig = {
    ...config,
    failedAttempts: shouldLock ? 0 : attempts,
    lockedUntilMs: shouldLock ? now + LOCKOUT_DURATION_MS : 0,
  };

  return {
    valid: false,
    nextConfig,
    lockoutRemainingSec: shouldLock ? Math.ceil(LOCKOUT_DURATION_MS / 1000) : 0,
  };
}

/**
 * Generates an integrity fingerprint for Book entries to verify local ledger integrity.
 */
export async function computeBookIntegrityHash(entries: BookEntry[]): Promise<string> {
  const canonical = [...entries]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((e) => ({
      id: e.id,
      p: e.person_name,
      pa: Math.round(e.principal_amount * 100),
      ra: Math.round(e.recovered_amount * 100),
      pe: Math.round(e.pending_amount * 100),
      st: e.status,
      gd: e.given_date,
      rc: e.repayments.length,
    }));
  const fullHash = await sha256Hex(JSON.stringify(canonical));
  return fullHash.slice(0, 16).toUpperCase();
}

async function deriveAesKey(passphrase: string, salt: Uint8Array, usage: KeyUsage[]): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  const saltBuffer = salt.buffer.slice(salt.byteOffset, salt.byteOffset + salt.byteLength) as ArrayBuffer;
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usage
  );
}

/**
 * Encrypts full app & Book ledger state into AES-256-GCM authenticated vault JSON.
 */
export async function encryptVaultBackup(payload: unknown, passphrase: string): Promise<string> {
  if (!passphrase || passphrase.length < 4) {
    throw new Error('Passphrase/PIN must be at least 4 characters.');
  }
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }

  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(salt);
  crypto.getRandomValues(iv);

  const key = await deriveAesKey(passphrase, salt, ['encrypt']);
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const encryptedBuffer = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);

  return JSON.stringify(
    {
      format: 'HUNTER_ENCRYPTED_VAULT_V1',
      alg: 'AES-256-GCM+PBKDF2-SHA256',
      createdAt: new Date().toISOString(),
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(encryptedBuffer)),
    },
    null,
    2
  );
}

/**
 * Decrypts and validates a `.huntervault` encrypted backup string.
 */
export async function decryptVaultBackup<T = any>(vaultJsonStr: string, passphrase: string): Promise<T> {
  if (!passphrase || passphrase.length < 4) {
    throw new Error('Enter your backup passphrase or PIN.');
  }
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto API is unavailable in this environment.');
  }

  let parsed: any;
  try {
    parsed = JSON.parse(vaultJsonStr);
  } catch {
    throw new Error('Invalid backup file format.');
  }

  if (parsed?.format !== 'HUNTER_ENCRYPTED_VAULT_V1' || !parsed.salt || !parsed.iv || !parsed.ciphertext) {
    throw new Error('Unsupported or corrupted Hunter Vault backup file.');
  }

  const salt = base64ToBytes(parsed.salt);
  const iv = base64ToBytes(parsed.iv);
  const ciphertext = base64ToBytes(parsed.ciphertext);
  const ivBuffer = iv.buffer.slice(iv.byteOffset, iv.byteOffset + iv.byteLength) as ArrayBuffer;
  const ctBuffer = ciphertext.buffer.slice(
    ciphertext.byteOffset,
    ciphertext.byteOffset + ciphertext.byteLength
  ) as ArrayBuffer;

  const key = await deriveAesKey(passphrase, salt, ['decrypt']);
  try {
    const decryptedBuffer = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ivBuffer }, key, ctBuffer);
    const jsonText = new TextDecoder().decode(decryptedBuffer);
    return JSON.parse(jsonText) as T;
  } catch {
    throw new Error('Wrong passphrase/PIN or tampered backup file.');
  }
}

export function maskPersonName(name: string): string {
  const clean = name.trim();
  if (!clean) return '••••';
  const parts = clean.split(/\s+/);
  return parts.map((p) => (p.length <= 1 ? '•' : `${p[0]}${'•'.repeat(Math.min(4, p.length - 1))}`)).join(' ');
}

export function maskCurrency(): string {
  return '₹••••';
}

