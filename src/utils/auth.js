/**
 * Local authentication, strong password validation, salted PBKDF2 password
 * hashing, and username-scoped profile persistence helpers.
 *
 * NOTE: This repository currently runs 100% locally in the browser using
 * Web Crypto PBKDF2-SHA256 + localStorage/sessionStorage (no backend server,
 * MongoDB Atlas URI, or external API keys are present or exposed in frontend code).
 */

import { STORAGE_KEYS } from './constants.js';
import { getStorageItem, removeStorageItem, setStorageItem } from './storage.js';

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/;
const PBKDF2_ITERATIONS = 100000;

export const PASSWORD_RULES = [
  {
    id: 'minLength',
    label: 'At least 8 characters',
    test: (value) => value.length >= 8,
  },
  {
    id: 'hasUpper',
    label: 'At least one uppercase letter (A–Z)',
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: 'hasLower',
    label: 'At least one lowercase letter (a–z)',
    test: (value) => /[a-z]/.test(value),
  },
  {
    id: 'hasNumber',
    label: 'At least one number (0–9)',
    test: (value) => /[0-9]/.test(value),
  },
  {
    id: 'hasSpecial',
    label: 'At least one special character (e.g., @, #, $, %, !)',
    test: (value) => /[^A-Za-z0-9\s]/.test(value),
  },
];

/**
 * Evaluates a password against every strong-password policy rule.
 * @param {string} password
 */
export function evaluatePasswordStrength(password) {
  const value = String(password || '');
  const checks = PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    passed: rule.test(value),
  }));

  const passedCount = checks.filter((c) => c.passed).length;
  const isValid = passedCount === PASSWORD_RULES.length;

  let label = 'Too weak';
  if (isValid) label = 'Strong';
  else if (passedCount === 4) label = 'Good';
  else if (passedCount >= 2) label = 'Fair';
  else if (passedCount === 1) label = 'Weak';

  return {
    checks,
    passedCount,
    totalRules: PASSWORD_RULES.length,
    percent: Math.round((passedCount / PASSWORD_RULES.length) * 100),
    isValid,
    label,
  };
}

/**
 * Normalizes a username for case-insensitive lookup and storage keys.
 * @param {string} username
 * @returns {string}
 */
export function normalizeUsername(username) {
  return String(username || '').trim().toLowerCase();
}

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex) {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i += 1) {
    arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

/**
 * Legacy deterministic fallback hash kept solely to verify previously stored
 * `proto_*` local accounts or environments without Web Crypto subtle support.
 */
export function hashPrototypePassword(password, salt = '') {
  const input = `briefready_proto_v1:${normalizeUsername(salt)}:${password}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }

  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);

  const partA = (h2 >>> 0).toString(16).padStart(8, '0');
  const partB = (h1 >>> 0).toString(16).padStart(8, '0');
  return `proto_${partA}${partB}`;
}

/**
 * Secure per-user salted PBKDF2-SHA256 password hash via Web Crypto API.
 * Format: `pbkdf2$<iterations>$<saltHex>$<hashHex>`
 */
export async function hashPasswordSecure(password, existingSaltHex = null) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Secure Web Crypto hashing is unavailable in this browser context.');
  }

  const encoder = new TextEncoder();
  const saltBytes = existingSaltHex
    ? hexToBytes(existingSaltHex)
    : globalThis.crypto.getRandomValues(new Uint8Array(16));

  const keyMaterial = await subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derived = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );

  return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToHex(saltBytes)}$${bytesToHex(new Uint8Array(derived))}`;
}

function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Verifies a password against a stored PBKDF2 hash (or legacy proto_* hash).
 */
export async function verifyStoredPassword(password, storedHash, usernameKey) {
  if (!storedHash || typeof storedHash !== 'string') return false;

  if (storedHash.startsWith('pbkdf2$')) {
    const [, iterStr, saltHex, hashHex] = storedHash.split('$');
    const iterations = Number(iterStr) || PBKDF2_ITERATIONS;
    const subtle = globalThis.crypto?.subtle;
    if (!subtle || !saltHex || !hashHex) return false;

    const encoder = new TextEncoder();
    const keyMaterial = await subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derived = await subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: hexToBytes(saltHex),
        iterations,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    const candidateHex = bytesToHex(new Uint8Array(derived));
    return constantTimeEqual(candidateHex, hashHex);
  }

  // Backwards-compatible check for pre-existing local accounts
  return constantTimeEqual(
    hashPrototypePassword(password, usernameKey),
    storedHash
  );
}

/**
 * Validates registration form values against the strong password policy.
 */
export function validateRegistrationInput({
  fullName,
  username,
  password,
  confirmPassword,
}) {
  const errors = {};
  const trimmedName = String(fullName || '').trim();
  const trimmedUsername = String(username || '').trim();

  if (!trimmedName) {
    errors.fullName = 'Please enter your full name.';
  } else if (trimmedName.length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.';
  }

  if (!trimmedUsername) {
    errors.username = 'Please choose a username.';
  } else if (trimmedUsername.length < 3 || trimmedUsername.length > 24) {
    errors.username = 'Username must be between 3 and 24 characters.';
  } else if (!USERNAME_PATTERN.test(trimmedUsername)) {
    errors.username =
      'Use only letters, numbers, dots (.), hyphens (-), or underscores (_).';
  }

  const strength = evaluatePasswordStrength(password);
  if (!password) {
    errors.password = 'Please create a strong password.';
  } else if (!strength.isValid) {
    const firstMissing = strength.checks.find((c) => !c.passed);
    errors.password = `Password requirement not met: ${firstMissing?.label || 'use a stronger password'}.`;
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password && confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

/**
 * Validates login form values and returns field-level error messages.
 */
export function validateLoginInput({ username, password }) {
  const errors = {};
  if (!String(username || '').trim()) {
    errors.username = 'Please enter your username.';
  }
  if (!password) {
    errors.password = 'Please enter your password.';
  }
  return errors;
}

/**
 * Reads all locally stored accounts.
 * @returns {Array<object>}
 */
export function getStoredAccounts() {
  const accounts = getStorageItem(STORAGE_KEYS.ACCOUNTS, []);
  return Array.isArray(accounts) ? accounts : [];
}

/**
 * Finds an account by username (case-insensitive).
 * @param {string} username
 * @returns {object | null}
 */
export function findAccountByUsername(username) {
  const key = normalizeUsername(username);
  if (!key) return null;
  return (
    getStoredAccounts().find((account) => account.usernameKey === key) || null
  );
}

/**
 * Creates a new local account using salted PBKDF2-SHA256 password hashing.
 */
export async function registerLocalAccountAsync({
  fullName,
  username,
  password,
  confirmPassword,
}) {
  const errors = validateRegistrationInput({
    fullName,
    username,
    password,
    confirmPassword,
  });

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const trimmedName = fullName.trim();
  const trimmedUsername = username.trim();
  const usernameKey = normalizeUsername(trimmedUsername);

  if (findAccountByUsername(usernameKey)) {
    return {
      ok: false,
      errors: {
        username: 'That username is already taken. Please choose another.',
      },
    };
  }

  let passwordHash;
  try {
    passwordHash = await hashPasswordSecure(password);
  } catch {
    return {
      ok: false,
      formError:
        'Unable to securely hash password in this browser context. Please use a modern browser over localhost or HTTPS.',
    };
  }

  const newAccount = {
    id: `acc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    fullName: trimmedName,
    username: trimmedUsername,
    usernameKey,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  const accounts = getStoredAccounts();
  accounts.push(newAccount);
  const saved = setStorageItem(STORAGE_KEYS.ACCOUNTS, accounts);

  if (!saved) {
    return {
      ok: false,
      formError:
        'Unable to save your account in browser storage. Check storage settings and try again.',
    };
  }

  return { ok: true, account: toPublicUser(newAccount) };
}

/**
 * Authenticates credentials against stored accounts (supports PBKDF2 and
 * transparently upgrades legacy local hashes after a successful login).
 */
export async function authenticateLocalAccountAsync({ username, password }) {
  const errors = validateLoginInput({ username, password });
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const usernameKey = normalizeUsername(username);
  const account = findAccountByUsername(usernameKey);
  if (!account) {
    return {
      ok: false,
      formError: 'Invalid username or password. Please check your credentials and try again.',
    };
  }

  const valid = await verifyStoredPassword(
    password,
    account.passwordHash,
    usernameKey
  );
  if (!valid) {
    return {
      ok: false,
      formError: 'Invalid username or password. Please check your credentials and try again.',
    };
  }

  // Upgrade legacy proto_* hash to salted PBKDF2 on successful login
  if (
    !String(account.passwordHash || '').startsWith('pbkdf2$') &&
    globalThis.crypto?.subtle
  ) {
    try {
      const upgradedHash = await hashPasswordSecure(password);
      const accounts = getStoredAccounts();
      const idx = accounts.findIndex((a) => a.usernameKey === usernameKey);
      if (idx !== -1) {
        accounts[idx] = { ...accounts[idx], passwordHash: upgradedHash };
        setStorageItem(STORAGE_KEYS.ACCOUNTS, accounts);
      }
    } catch {
      // Non-fatal: keep login succeeding even if upgrade fails
    }
  }

  return { ok: true, account: toPublicUser(account) };
}

/**
 * Strips credential fields before exposing a user object to React state.
 */
export function toPublicUser(account) {
  if (!account) return null;
  return {
    id: account.id,
    fullName: account.fullName,
    username: account.username,
    usernameKey: account.usernameKey,
    createdAt: account.createdAt,
  };
}

/**
 * Reads the active session from localStorage (remembered) or sessionStorage.
 */
export function getActiveSession() {
  const persistent = getStorageItem(STORAGE_KEYS.SESSION, null);
  if (persistent && persistent.usernameKey) {
    return { ...persistent, remembered: true };
  }

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEYS.SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.usernameKey
      ? { ...parsed, remembered: false }
      : null;
  } catch {
    return null;
  }
}

/**
 * Persists a login session.
 * - rememberMe === true  -> localStorage (survives browser restarts & refreshes)
 * - rememberMe === false -> sessionStorage (survives refreshes for this tab)
 */
export function saveActiveSession(user, rememberMe = true) {
  clearActiveSession();

  const payload = {
    usernameKey: user.usernameKey,
    loggedInAt: new Date().toISOString(),
  };

  if (rememberMe) {
    setStorageItem(STORAGE_KEYS.SESSION, payload);
  } else {
    try {
      window.sessionStorage.setItem(
        STORAGE_KEYS.SESSION,
        JSON.stringify(payload)
      );
    } catch {
      setStorageItem(STORAGE_KEYS.SESSION, payload);
    }
  }
}

/**
 * Removes any active session from both localStorage and sessionStorage.
 */
export function clearActiveSession() {
  removeStorageItem(STORAGE_KEYS.SESSION);
  try {
    window.sessionStorage.removeItem(STORAGE_KEYS.SESSION);
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Reads all stored freelancer profiles keyed by usernameKey.
 * @returns {Record<string, object>}
 */
export function getAllProfiles() {
  const profiles = getStorageItem(STORAGE_KEYS.PROFILES, {});
  return profiles && typeof profiles === 'object' && !Array.isArray(profiles)
    ? profiles
    : {};
}

/**
 * Loads the profile associated with a specific username.
 * @param {string} username
 * @returns {object | null}
 */
export function getProfileByUsername(username) {
  const key = normalizeUsername(username);
  if (!key) return null;
  const profiles = getAllProfiles();
  return profiles[key] || null;
}

/**
 * Saves or updates a freelancer profile associated with a username,
 * and keeps the account's fullName synchronized.
 */
export function saveProfileForUsername(username, profileData) {
  const key = normalizeUsername(username);
  if (!key) return { ok: false, error: 'Missing active username.' };

  const profiles = getAllProfiles();
  const nextProfile = {
    ...profileData,
    usernameKey: key,
    fullName: String(profileData.fullName || '').trim(),
    title: String(profileData.title || '').trim(),
    bio: String(profileData.bio || '').trim(),
    skills: Array.isArray(profileData.skills) ? profileData.skills : [],
    experienceLevel: profileData.experienceLevel || '',
    preferredDomains: Array.isArray(profileData.preferredDomains)
      ? profileData.preferredDomains
      : [],
    workPreferences: Array.isArray(profileData.workPreferences)
      ? profileData.workPreferences
      : [],
    tools: Array.isArray(profileData.tools) ? profileData.tools : [],
    isComplete: Boolean(profileData.isComplete),
    updatedAt: new Date().toISOString(),
  };

  profiles[key] = nextProfile;
  const saved = setStorageItem(STORAGE_KEYS.PROFILES, profiles);

  if (!saved) {
    return {
      ok: false,
      error: 'Unable to save profile in browser localStorage.',
    };
  }

  if (nextProfile.fullName) {
    const accounts = getStoredAccounts();
    const index = accounts.findIndex((acc) => acc.usernameKey === key);
    if (index !== -1 && accounts[index].fullName !== nextProfile.fullName) {
      accounts[index] = {
        ...accounts[index],
        fullName: nextProfile.fullName,
      };
      setStorageItem(STORAGE_KEYS.ACCOUNTS, accounts);
    }
  }

  return { ok: true, profile: nextProfile };
}
