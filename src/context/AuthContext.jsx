import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  authenticateLocalAccount,
  clearActiveSession,
  findAccountByUsername,
  getActiveSession,
  getProfileByUsername,
  registerLocalAccount,
  saveActiveSession,
  saveProfileForUsername,
  toPublicUser,
} from '../utils/auth';

const AuthContext = createContext(null);

function loadInitialAuthState() {
  const session = getActiveSession();
  if (!session) {
    return { user: null, profile: null, remembered: true };
  }

  const account = findAccountByUsername(session.usernameKey);
  if (!account) {
    clearActiveSession();
    return { user: null, profile: null, remembered: true };
  }

  return {
    user: toPublicUser(account),
    profile: getProfileByUsername(account.usernameKey),
    remembered: Boolean(session.remembered),
  };
}

/**
 * Manages local prototype authentication, active session persistence,
 * and the logged-in freelancer's profile state.
 */
export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(loadInitialAuthState);

  const register = useCallback((formValues) => {
    const result = registerLocalAccount(formValues);
    if (!result.ok) {
      return result;
    }

    // Automatically sign in newly registered users so they proceed to onboarding
    saveActiveSession(result.account, true);
    setAuthState({
      user: result.account,
      profile: null,
      remembered: true,
    });

    return result;
  }, []);

  const login = useCallback((formValues, rememberMe = true) => {
    const result = authenticateLocalAccount(formValues);
    if (!result.ok) {
      return result;
    }

    saveActiveSession(result.account, rememberMe);
    const profile = getProfileByUsername(result.account.usernameKey);

    setAuthState({
      user: result.account,
      profile,
      remembered: Boolean(rememberMe),
    });

    return { ...result, profile };
  }, []);

  const logout = useCallback(() => {
    clearActiveSession();
    setAuthState({ user: null, profile: null, remembered: true });
  }, []);

  const saveProfile = useCallback(
    (profileData) => {
      if (!authState.user) {
        return { ok: false, error: 'You must be logged in to save a profile.' };
      }

      const result = saveProfileForUsername(
        authState.user.usernameKey,
        profileData
      );
      if (!result.ok) {
        return result;
      }

      setAuthState((prev) => ({
        ...prev,
        user:
          prev.user && result.profile.fullName
            ? { ...prev.user, fullName: result.profile.fullName }
            : prev.user,
        profile: result.profile,
      }));

      return result;
    },
    [authState.user]
  );

  const value = useMemo(
    () => ({
      user: authState.user,
      profile: authState.profile,
      remembered: authState.remembered,
      isAuthenticated: Boolean(authState.user),
      isProfileComplete: Boolean(authState.profile?.isComplete),
      register,
      login,
      logout,
      saveProfile,
    }),
    [authState, register, login, logout, saveProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Access local authentication and freelancer profile state.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
