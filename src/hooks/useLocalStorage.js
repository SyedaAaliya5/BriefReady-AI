import { useState, useEffect, useCallback } from 'react';
import { getStorageItem, setStorageItem, removeStorageItem } from '../utils/storage';

/**
 * React hook that synchronizes component state with browser localStorage.
 * Falls back cleanly if storage is unavailable or contains malformed JSON.
 *
 * @template T
 * @param {string} key - The localStorage key to bind to.
 * @param {T | (() => T)} initialValue - Default value when the key does not exist.
 * @returns {[T, (value: T | ((prev: T) => T)) => void, () => void]}
 */
export function useLocalStorage(key, initialValue) {
  const resolveInitialValue = () => {
    const fallback =
      typeof initialValue === 'function' ? initialValue() : initialValue;
    return getStorageItem(key, fallback);
  };

  const [storedValue, setStoredValue] = useState(resolveInitialValue);

  const setValue = useCallback(
    (value) => {
      setStoredValue((prev) => {
        const nextValue = value instanceof Function ? value(prev) : value;
        setStorageItem(key, nextValue);
        return nextValue;
      });
    },
    [key]
  );

  const removeValue = useCallback(() => {
    removeStorageItem(key);
    const fallback =
      typeof initialValue === 'function' ? initialValue() : initialValue;
    setStoredValue(fallback);
  }, [key, initialValue]);

  // Keep multiple browser tabs synchronized for the same key.
  useEffect(() => {
    function handleStorageEvent(event) {
      if (event.key !== key) return;
      if (event.newValue === null) {
        const fallback =
          typeof initialValue === 'function' ? initialValue() : initialValue;
        setStoredValue(fallback);
        return;
      }
      try {
        setStoredValue(JSON.parse(event.newValue));
      } catch {
        // Ignore non-JSON updates from outside the app.
      }
    }

    window.addEventListener('storage', handleStorageEvent);
    return () => window.removeEventListener('storage', handleStorageEvent);
  }, [key, initialValue]);

  return [storedValue, setValue, removeValue];
}
