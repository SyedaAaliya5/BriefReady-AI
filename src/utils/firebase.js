/**
 * Firebase configuration and Authentication service helpers.
 *
 * All configuration values are read strictly from Vite environment variables
 * (`.env.local`, never committed). No secrets or fallback keys are hardcoded.
 */

import { getApp, getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || undefined,
};

const REQUIRED_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
];

/**
 * Returns the list of missing required Firebase environment variable names.
 * @returns {string[]}
 */
export function getMissingFirebaseEnvVars() {
  return REQUIRED_ENV_KEYS.filter((key) => !import.meta.env[key]);
}

/**
 * True when all required Firebase Vite environment variables are present.
 */
export const isFirebaseConfigured = getMissingFirebaseEnvVars().length === 0;

let app = null;
let auth = null;
let googleProvider = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { app, auth, googleProvider };

/**
 * Returns the Firebase ActionCodeSettings for passwordless email-link sign-in.
 * Uses `VITE_FIREBASE_EMAIL_LINK_REDIRECT_URL` when set, otherwise falls back
 * to the current origin's `/login` route (works for localhost and production).
 */
export function getEmailLinkActionCodeSettings() {
  const configuredUrl = import.meta.env.VITE_FIREBASE_EMAIL_LINK_REDIRECT_URL;
  const fallbackUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/login` : '';

  return {
    url: configuredUrl || fallbackUrl,
    handleCodeInApp: true,
  };
}

/**
 * Maps Firebase Authentication error codes to clear, user-friendly messages.
 * @param {unknown} error
 * @param {string} [fallback]
 * @returns {string}
 */
export function getFirebaseAuthErrorMessage(
  error,
  fallback = 'Authentication failed. Please try again.'
) {
  const code = error && typeof error === 'object' ? error.code : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please choose a stronger password.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet. Please enable it in Firebase Console.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before completing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups and try again.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open. Please finish or close it first.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method. Log in using your original method.';
    case 'auth/invalid-action-code':
      return 'This sign-in link is invalid or has already been used. Please request a new link.';
    case 'auth/expired-action-code':
      return 'This sign-in link has expired. Please request a new sign-in link.';
    case 'auth/unauthorized-continue-uri':
      return 'This app domain is not authorized for email-link sign-in. Add it to Authorized domains in Firebase Console.';
    case 'auth/missing-continue-uri':
    case 'auth/invalid-continue-uri':
      return 'The email sign-in redirect URL is invalid. Check your configuration.';
    case 'auth/configuration-not-found':
    case 'auth/invalid-api-key':
      return 'Firebase configuration is invalid or incomplete. Check your .env.local settings.';
    default:
      if (error instanceof Error && error.message && !code) {
        return error.message;
      }
      return fallback;
  }
}
