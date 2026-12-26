/**
 * Authentication validation, strong password policy, Firebase-to-usernameKey
 * compatibility helpers, and username-scoped profile persistence helpers.
 *
 * SECURITY: Passwords and authentication tokens are NEVER stored in
 * localStorage or sessionStorage. Firebase Authentication manages credentials
 * and session persistence. Only non-secret profile metadata (uid -> username
 * mapping and freelancer onboarding profile) is stored locally for
 * compatibility with existing usernameKey-scoped project storage.
 */

import { STORAGE_KEYS } from './constants.js';
import { getStorageItem, removeStorageItem, setStorageItem } from './storage.js';

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

/**
 * Normalizes an email address for Firebase Auth requests.
 * @param {string} email
 * @returns {string}
 */
export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

/**
 * Validates registration form values (full name, username, email, strong
 * password policy, and password confirmation).
 */
export function validateRegistrationInput({
  fullName,
  username,
  email,
  password,
  confirmPassword,
}) {
  const errors = {};
  const trimmedName = String(fullName || '').trim();
  const trimmedUsername = String(username || '').trim();
  const trimmedEmail = String(email || '').trim();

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

  if (!trimmedEmail) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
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
 * Validates an email address only (used for passwordless email-link sign-in).
 */
export function validateEmailInput(email) {
  const errors = {};
  const trimmedEmail = String(email || '').trim();

  if (!trimmedEmail) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  return errors;
}

/**
 * Temporarily stores the user's email address (never passwords or tokens)
 * so same-device Firebase Email Link completion can verify without re-typing.
 */
export function setPendingEmailForSignIn(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return;
  setStorageItem(STORAGE_KEYS.EMAIL_FOR_SIGN_IN, normalized);
}

/**
 * Reads the temporarily stored email address for email-link completion.
 */
export function getPendingEmailForSignIn() {
  const value = getStorageItem(STORAGE_KEYS.EMAIL_FOR_SIGN_IN, '');
  return typeof value === 'string' ? value : '';
}

/**
 * Removes the temporarily stored email address after link sign-in completes
 * or is cancelled.
 */
export function clearPendingEmailForSignIn() {
  removeStorageItem(STORAGE_KEYS.EMAIL_FOR_SIGN_IN);
}

/**
 * Validates email/password login form values and returns field-level errors.
 */
export function validateLoginInput({ email, password }) {
  const errors = {};
  const trimmedEmail = String(email || '').trim();

  if (!trimmedEmail) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Please enter your password.';
  }

  return errors;
}

/**
 * Reads the non-secret uid -> { username, usernameKey } mapping from storage.
 * Contains NO passwords or authentication tokens.
 * @returns {Record<string, { username: string, usernameKey: string }>}
 */
function getUserMetaMap() {
  const meta = getStorageItem(STORAGE_KEYS.USER_META, {});
  return meta && typeof meta === 'object' && !Array.isArray(meta) ? meta : {};
}

/**
 * Checks whether a usernameKey is already claimed by a different Firebase UID
 * in local non-secret metadata.
 */
export function isUsernameTakenLocally(username, excludeUid = null) {
  const key = normalizeUsername(username);
  if (!key) return false;
  const meta = getUserMetaMap();
  return Object.entries(meta).some(
    ([uid, entry]) => uid !== excludeUid && entry?.usernameKey === key
  );
}

/**
 * Saves the non-secret username mapping for a Firebase user UID.
 */
export function saveUserMeta(uid, username) {
  if (!uid) return null;
  const trimmed = String(username || '').trim();
  const usernameKey = normalizeUsername(trimmed);
  if (!usernameKey) return null;

  const meta = getUserMetaMap();
  const entry = { username: trimmed, usernameKey };
  meta[uid] = entry;
  setStorageItem(STORAGE_KEYS.USER_META, meta);
  return entry;
}

/**
 * Derives a clean, valid username (3–24 chars) from a Firebase user's email
 * or display name without overwriting any existing mapping.
 */
function deriveUsernameForFirebaseUser(firebaseUser) {
  const emailPrefix = String(firebaseUser?.email || '').split('@')[0] || '';
  const rawBase = (emailPrefix || firebaseUser?.displayName || 'freelancer')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '')
    .replace(/^[._-]+|[._-]+$/g, '');

  let base = rawBase.slice(0, 24);
  if (base.length < 3) {
    base = `user_${String(firebaseUser?.uid || 'app').slice(0, 6).toLowerCase()}`;
  }

  if (!isUsernameTakenLocally(base, firebaseUser?.uid)) {
    return base;
  }

  const suffix = `_${String(firebaseUser?.uid || '1').slice(0, 4).toLowerCase()}`;
  return `${base.slice(0, 24 - suffix.length)}${suffix}`;
}

/**
 * Resolves (and persists if new) the non-secret username mapping for a
 * Firebase user so existing usernameKey-scoped profiles and projects keep working.
 */
export function resolveUsernameForFirebaseUser(firebaseUser, preferredUsername = '') {
  const uid = firebaseUser?.uid;
  if (!uid) {
    return { username: 'freelancer', usernameKey: 'freelancer' };
  }

  const meta = getUserMetaMap();
  if (meta[uid]?.usernameKey) {
    return meta[uid];
  }

  const chosen =
    preferredUsername && preferredUsername.trim().length >= 3
      ? preferredUsername.trim()
      : deriveUsernameForFirebaseUser(firebaseUser);

  return saveUserMeta(uid, chosen) || {
    username: chosen,
    usernameKey: normalizeUsername(chosen),
  };
}

/**
 * Converts a Firebase User object into the sanitized public user shape used
 * across BriefReady AI. Never exposes tokens or credentials.
 */
export function toPublicUser(firebaseUser, usernameEntry = null, profile = null) {
  if (!firebaseUser) return null;
  const resolved = usernameEntry || resolveUsernameForFirebaseUser(firebaseUser);
  const providerId =
    firebaseUser.providerData?.[0]?.providerId || 'password';

  return {
    id: firebaseUser.uid,
    uid: firebaseUser.uid,
    email: firebaseUser.email || '',
    fullName:
      profile?.fullName ||
      firebaseUser.displayName ||
      resolved.username,
    username: resolved.username,
    usernameKey: resolved.usernameKey,
    photoURL: firebaseUser.photoURL || '',
    providerId,
    emailVerified: Boolean(firebaseUser.emailVerified),
    createdAt: firebaseUser.metadata?.creationTime || new Date().toISOString(),
  };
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
 * Saves or updates a freelancer profile associated with a usernameKey.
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

  return { ok: true, profile: nextProfile };
}
