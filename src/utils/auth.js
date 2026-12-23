/**
 * Local prototype authentication, validation, and profile persistence helpers.
 *
 * IMPORTANT: This is a browser-only prototype authentication system intended
 * for local demos and hackathons — not production-grade security. Never enter
 * real passwords or sensitive personal information.
 */

import { STORAGE_KEYS } from './constants.js';
import { getStorageItem, removeStorageItem, setStorageItem } from './storage.js';

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/;

/**
 * Normalizes a username for case-insensitive lookup and storage keys.
 * @param {string} username
 * @returns {string}
 */
export function normalizeUsername(username) {
  return String(username || '').trim().toLowerCase();
}

/**
 * Deterministic local prototype password digest (avoids saving plain text
 * directly in localStorage while working synchronously on localhost/http).
 * @param {string} password
 * @param {string} salt
 * @returns {string}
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
 * Validates registration form values and returns field-level error messages.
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

  if (!password) {
    errors.password = 'Please create a password.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters long.';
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
 * Creates a new local prototype account.
 * Prevents duplicate usernames case-insensitively.
 */
export function registerLocalAccount({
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

  const newAccount = {
    id: `acc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    fullName: trimmedName,
    username: trimmedUsername,
    usernameKey,
    passwordHash: hashPrototypePassword(password, usernameKey),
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
 * Authenticates credentials against locally stored accounts.
 */
export function authenticateLocalAccount({ username, password }) {
  const errors = validateLoginInput({ username, password });
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const usernameKey = normalizeUsername(username);
  const account = findAccountByUsername(usernameKey);
  if (!account) {
    return {
      ok: false,
      formError:
        'No account found with that username. Please check your spelling or create a new account.',
    };
  }

  const expectedHash = hashPrototypePassword(password, usernameKey);
  if (account.passwordHash !== expectedHash) {
    return {
      ok: false,
      formError: 'Incorrect password. Please try again.',
    };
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
      // Fallback gracefully to localStorage if sessionStorage is restricted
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

  // Keep account display name aligned with profile edits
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
