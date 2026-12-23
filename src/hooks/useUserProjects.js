import { useCallback, useEffect, useState } from 'react';
import {
  computeProjectStats,
  getProjectsByUsername,
  PROJECTS_UPDATED_EVENT,
} from '../utils/projects';
import { STORAGE_KEYS } from '../utils/constants';

/**
 * Subscribes to the logged-in user's locally stored projects and exposes
 * live computed statistics synchronized across updates and browser tabs.
 *
 * @param {string | undefined} usernameKey
 */
export function useUserProjects(usernameKey) {
  const [projects, setProjects] = useState(() =>
    usernameKey ? getProjectsByUsername(usernameKey) : []
  );

  const refresh = useCallback(() => {
    setProjects(usernameKey ? getProjectsByUsername(usernameKey) : []);
  }, [usernameKey]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    function handleProjectUpdate(event) {
      if (!event.detail?.usernameKey || event.detail.usernameKey === usernameKey) {
        refresh();
      }
    }

    function handleStorageEvent(event) {
      if (event.key === STORAGE_KEYS.PROJECTS || event.key === null) {
        refresh();
      }
    }

    window.addEventListener(PROJECTS_UPDATED_EVENT, handleProjectUpdate);
    window.addEventListener('storage', handleStorageEvent);
    return () => {
      window.removeEventListener(PROJECTS_UPDATED_EVENT, handleProjectUpdate);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [usernameKey, refresh]);

  const stats = computeProjectStats(projects);

  return { projects, stats, refresh };
}
