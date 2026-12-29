/**
 * LocalStorage project persistence, validation, and real-time dashboard
 * statistics helpers. All projects are strictly scoped per logged-in username
 * so multiple local accounts never mix project records.
 */

import { STORAGE_KEYS } from './constants.js';
import { getStorageItem, removeStorageItem, setStorageItem } from './storage.js';
import { normalizeUsername } from './auth.js';

export const PROJECTS_UPDATED_EVENT = 'briefready:projects-updated';

export const MIN_REQUEST_LENGTH = 25;
export const MIN_TITLE_LENGTH = 3;
export const MAX_TITLE_LENGTH = 100;

function emitProjectsUpdated(usernameKey) {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(
      new CustomEvent(PROJECTS_UPDATED_EVENT, { detail: { usernameKey } })
    );
  }
}

/**
 * Counts words in a text block cleanly.
 * @param {string} text
 * @returns {number}
 */
export function countWords(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Derives a clean default project title from the client request when the
 * optional title field is left blank.
 * @param {string} clientRequest
 * @returns {string}
 */
export function deriveProjectTitle(clientRequest) {
  const words = String(clientRequest || '')
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean);

  if (words.length === 0) return 'Untitled Client Project';
  const snippet = words.slice(0, 6).join(' ');
  const cleaned = snippet.replace(/[.,;:!?-]+$/, '');
  return words.length > 6 ? `${cleaned}...` : cleaned;
}

/**
 * Validates the New Project Analysis input form.
 * Project title is optional, but when supplied it must be valid length.
 */
export function validateProjectRequestInput({ clientRequest, title }) {
  const errors = {};
  const trimmedRequest = String(clientRequest || '').trim();
  const trimmedTitle = String(title || '').trim();

  if (!trimmedRequest) {
    errors.clientRequest =
      'Please paste your client project request before starting analysis.';
  } else if (trimmedRequest.length < MIN_REQUEST_LENGTH) {
    errors.clientRequest = `Your project request is a bit too short (${trimmedRequest.length} characters). Please include at least ${MIN_REQUEST_LENGTH} characters describing the goals or features.`;
  }

  if (title !== undefined && String(title).length > 0 && !trimmedTitle) {
    errors.title = 'Project title cannot contain only spaces.';
  } else if (trimmedTitle && trimmedTitle.length < MIN_TITLE_LENGTH) {
    errors.title = `Project title must be at least ${MIN_TITLE_LENGTH} characters long.`;
  } else if (trimmedTitle.length > MAX_TITLE_LENGTH) {
    errors.title = `Project title must be ${MAX_TITLE_LENGTH} characters or fewer.`;
  }

  return errors;
}

/**
 * Creates a clean empty analysis container so future modules can store
 * results without ever modifying or losing the original client request.
 */
export function createEmptyAnalysisState() {
  return {
    assumptions: null,
    skillMatch: null,
    smartQuestions: null,
    impactAnalysis: null,
    projectBrief: null,
    deliverables: null,
    scopeChanges: null,
    readiness: null,
  };
}

/**
 * Reads the internal map of projects keyed by normalized username.
 * @returns {Record<string, Array<object>>}
 */
export function getAllProjectsMap() {
  const raw = getStorageItem(STORAGE_KEYS.PROJECTS, {});
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

/**
 * Loads all projects belonging to a specific username, sorted newest first.
 * @param {string} username
 * @returns {Array<object>}
 */
export function getProjectsByUsername(username) {
  const key = normalizeUsername(username);
  if (!key) return [];
  const list = getAllProjectsMap()[key];
  if (!Array.isArray(list)) return [];
  return [...list].sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
}

/**
 * Loads a single project by id for the specified username.
 * @param {string} username
 * @param {string} projectId
 * @returns {object | null}
 */
export function getProjectById(username, projectId) {
  if (!projectId) return null;
  return (
    getProjectsByUsername(username).find((project) => project.id === projectId) ||
    null
  );
}

/**
 * Saves a new project record for the specified username.
 * Preserves the original client request separately from future analysis data.
 * @param {string} username
 * @param {object} projectInput
 */
export function createProjectForUsername(username, projectInput) {
  const key = normalizeUsername(username);
  if (!key) return { ok: false, error: 'Missing active username.' };

  const clientRequest = String(projectInput?.clientRequest || '').trim();
  const explicitTitle = String(projectInput?.title || '').trim();
  const title = explicitTitle || deriveProjectTitle(clientRequest);

  if (!title) {
    return { ok: false, error: 'Project title is required.' };
  }

  const now = new Date().toISOString();
  const summarySource = String(projectInput?.summary || clientRequest).trim();
  const summary =
    summarySource.length > 180
      ? `${summarySource.slice(0, 177).trimEnd()}...`
      : summarySource;

  const newProject = {
    id: `prj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    ownerUsernameKey: key,
    title,
    titleSource:
      projectInput?.titleSource ||
      (explicitTitle ? 'user_entered' : 'auto_generated'),
    clientRequest,
    summary,
    clientName: String(projectInput?.clientName || '').trim(),
    domain: String(projectInput?.domain || '').trim(),
    deadline: String(projectInput?.deadline || '').trim(),
    budget: String(projectInput?.budget || '').trim(),
    techStack: String(projectInput?.techStack || '').trim(),
    status: projectInput?.status || 'Analysis Started',
    hasBrief: Boolean(projectInput?.hasBrief),
    readinessScore:
      typeof projectInput?.readinessScore === 'number' &&
      !Number.isNaN(projectInput.readinessScore)
        ? Math.max(0, Math.min(100, Math.round(projectInput.readinessScore)))
        : null,
    analysis: {
      ...createEmptyAnalysisState(),
      ...(projectInput?.analysis && typeof projectInput.analysis === 'object'
        ? projectInput.analysis
        : {}),
    },
    createdAt: projectInput?.createdAt || now,
    updatedAt: now,
  };

  const map = getAllProjectsMap();
  const current = Array.isArray(map[key]) ? map[key] : [];
  map[key] = [newProject, ...current];

  const saved = setStorageItem(STORAGE_KEYS.PROJECTS, map);
  if (!saved) {
    return { ok: false, error: 'Unable to save project in browser storage.' };
  }

  emitProjectsUpdated(key);
  return { ok: true, project: newProject };
}

/**
 * Updates an existing project belonging to a username.
 * Never wipes the original `clientRequest` unless explicitly passed.
 */
export function updateProjectForUsername(username, projectId, updates) {
  const key = normalizeUsername(username);
  if (!key || !projectId) {
    return { ok: false, error: 'Invalid project reference.' };
  }

  const map = getAllProjectsMap();
  const current = Array.isArray(map[key]) ? map[key] : [];
  const index = current.findIndex((p) => p.id === projectId);
  if (index === -1) return { ok: false, error: 'Project not found.' };

  const existing = current[index];
  const nextClientRequest =
    updates.clientRequest !== undefined
      ? String(updates.clientRequest).trim()
      : existing.clientRequest;

  const nextSummary =
    updates.summary !== undefined
      ? updates.summary
      : updates.clientRequest !== undefined
        ? nextClientRequest.length > 180
          ? `${nextClientRequest.slice(0, 177).trimEnd()}...`
          : nextClientRequest
        : existing.summary;

  const updated = {
    ...existing,
    ...updates,
    id: existing.id,
    ownerUsernameKey: existing.ownerUsernameKey || key,
    clientRequest: nextClientRequest,
    summary: nextSummary,
    analysis: {
      ...createEmptyAnalysisState(),
      ...(existing.analysis || {}),
      ...(updates.analysis || {}),
    },
    updatedAt: new Date().toISOString(),
  };

  const nextList = [...current];
  nextList[index] = updated;
  map[key] = nextList;

  const saved = setStorageItem(STORAGE_KEYS.PROJECTS, map);
  if (!saved) {
    return { ok: false, error: 'Unable to update project in browser storage.' };
  }

  emitProjectsUpdated(key);
  return { ok: true, project: updated };
}

/**
 * Deletes any standalone localStorage analysis keys linked to a projectId.
 * @param {string} projectId
 */
function cleanupAssociatedAnalysisStorage(projectId) {
  if (typeof window === 'undefined' || !window.localStorage || !projectId) return;
  const suffix = `_${projectId}`;
  const keysToDelete = [];

  for (let i = 0; i < window.localStorage.length; i += 1) {
    const key = window.localStorage.key(i);
    if (
      key &&
      key.startsWith('briefready_analysis_') &&
      (key.endsWith(suffix) || key.includes(`${projectId}_`))
    ) {
      keysToDelete.push(key);
    }
  }

  keysToDelete.forEach((key) => removeStorageItem(key));
}

/**
 * Deletes a single project by id for the specified username, along with any
 * associated local analysis data.
 */
export function deleteProjectForUsername(username, projectId) {
  const key = normalizeUsername(username);
  if (!key || !projectId) {
    return { ok: false, error: 'Invalid project reference.' };
  }

  const map = getAllProjectsMap();
  const current = Array.isArray(map[key]) ? map[key] : [];
  const filtered = current.filter((p) => p.id !== projectId);
  map[key] = filtered;

  const saved = setStorageItem(STORAGE_KEYS.PROJECTS, map);
  if (!saved) {
    return {
      ok: false,
      error: 'Unable to delete project from browser storage.',
    };
  }

  cleanupAssociatedAnalysisStorage(projectId);
  emitProjectsUpdated(key);
  return { ok: true };
}

/**
 * Deletes all saved projects (and associated local analysis data) for a single
 * username, leaving other local accounts untouched.
 */
export function clearProjectsForUsername(username) {
  const key = normalizeUsername(username);
  if (!key) return false;

  const map = getAllProjectsMap();
  const existing = Array.isArray(map[key]) ? map[key] : [];
  existing.forEach((project) => cleanupAssociatedAnalysisStorage(project.id));

  map[key] = [];
  const saved = setStorageItem(STORAGE_KEYS.PROJECTS, map);
  if (saved) emitProjectsUpdated(key);
  return saved;
}

/**
 * Computes honest dashboard metrics strictly from real project records.
 * Returns `averageReadinessScore: null` when no project has a numeric score.
 * @param {Array<object>} projects
 */
export function computeProjectStats(projects = []) {
  const list = Array.isArray(projects) ? projects : [];
  const totalAnalyzed = list.length;
  const completedCount = list.filter(
    (p) => String(p.status || '').toLowerCase() === 'completed'
  ).length;
  const savedBriefsCount = list.filter(
    (p) => Boolean(p.hasBrief) || Boolean(p.analysis?.projectBrief)
  ).length;

  const scoredProjects = list.filter(
    (p) => typeof p.readinessScore === 'number' && !Number.isNaN(p.readinessScore)
  );
  const averageReadinessScore =
    scoredProjects.length > 0
      ? Math.round(
          scoredProjects.reduce((sum, p) => sum + p.readinessScore, 0) /
            scoredProjects.length
        )
      : null;

  return {
    totalAnalyzed,
    completedCount,
    savedBriefsCount,
    averageReadinessScore,
    scoredProjectsCount: scoredProjects.length,
  };
}
