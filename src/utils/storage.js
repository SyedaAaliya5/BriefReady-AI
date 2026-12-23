/**
 * Safe browser localStorage utility helpers.
 * Handles JSON serialization, parsing errors, and restricted storage
 * environments gracefully without crashing the UI.
 */

/**
 * Checks whether browser localStorage is available and writable.
 * @returns {boolean}
 */
export function isStorageAvailable() {
  try {
    const testKey = '__briefready_storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Reads and parses a JSON value from localStorage.
 * @template T
 * @param {string} key
 * @param {T} [fallback=null]
 * @returns {T}
 */
export function getStorageItem(key, fallback = null) {
  if (!isStorageAvailable()) {
    return fallback;
  }

  try {
    const rawValue = window.localStorage.getItem(key);
    if (rawValue === null) {
      return fallback;
    }
    return JSON.parse(rawValue);
  } catch (error) {
    console.warn(`[BriefReady Storage] Failed to read "${key}":`, error);
    return fallback;
  }
}

/**
 * Serializes and saves a value to localStorage.
 * @param {string} key
 * @param {*} value
 * @returns {boolean} True if saved successfully.
 */
export function setStorageItem(key, value) {
  if (!isStorageAvailable()) {
    return false;
  }

  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    return true;
  } catch (error) {
    console.warn(`[BriefReady Storage] Failed to save "${key}":`, error);
    return false;
  }
}

/**
 * Removes a single key from localStorage.
 * @param {string} key
 * @returns {boolean} True if removed successfully.
 */
export function removeStorageItem(key) {
  if (!isStorageAvailable()) {
    return false;
  }

  try {
    window.localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.warn(`[BriefReady Storage] Failed to remove "${key}":`, error);
    return false;
  }
}

/**
 * Clears only BriefReady AI keys (prefixed with "briefready_"),
 * leaving any unrelated browser storage untouched.
 * @returns {number} Number of removed keys.
 */
export function clearAppStorage() {
  if (!isStorageAvailable()) {
    return 0;
  }

  const keysToRemove = [];
  for (let i = 0; i < window.localStorage.length; i += 1) {
    const key = window.localStorage.key(i);
    if (key && key.startsWith('briefready_')) {
      keysToRemove.push(key);
    }
  }

  keysToRemove.forEach((key) => window.localStorage.removeItem(key));
  return keysToRemove.length;
}
