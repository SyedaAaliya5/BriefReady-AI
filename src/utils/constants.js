/**
 * Application-wide constants for BriefReady AI.
 * Keeps localStorage keys and configuration values centralized
 * so upcoming feature modules stay consistent.
 */

export const APP_INFO = {
  name: 'BriefReady AI',
  tagline: 'Understand Projects. Define Scope. Deliver with Confidence.',
  subtitle: 'Freelancer Project Intelligence & Scope Management',
  version: '0.2.0',
};

export const STORAGE_KEYS = {
  // Core preferences
  LANGUAGE: 'briefready_language',
  // Local prototype auth & freelancer profile storage
  ACCOUNTS: 'briefready_accounts',
  PROFILES: 'briefready_profiles',
  SESSION: 'briefready_session',
  // Upcoming feature namespaces (reserved for future modules)
  PROJECTS: 'briefready_projects',
};

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

export const DEFAULT_LANGUAGE = 'en';
