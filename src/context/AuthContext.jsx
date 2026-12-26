import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  clearPendingEmailForSignIn,
  getProfileByUsername,
  isUsernameTakenLocally,
  normalizeEmail,
  resolveUsernameForFirebaseUser,
  saveProfileForUsername,
  saveUserMeta,
  setPendingEmailForSignIn,
  toPublicUser,
  validateEmailInput,
  validateLoginInput,
  validateRegistrationInput,
} from '../utils/auth';
import {
  auth,
  getEmailLinkActionCodeSettings,
  getFirebaseAuthErrorMessage,
  getMissingFirebaseEnvVars,
  googleProvider,
  isFirebaseConfigured,
} from '../utils/firebase';

const AuthContext = createContext(null);

function getUnconfiguredError() {
  const missing = getMissingFirebaseEnvVars();
  return `Firebase is not configured yet. Add ${missing.join(', ')} to .env.local and restart the dev server.`;
}

function buildAuthState(firebaseUser, preferredUsername = '') {
  if (!firebaseUser) {
    return { user: null, profile: null, remembered: true };
  }

  const usernameEntry = resolveUsernameForFirebaseUser(
    firebaseUser,
    preferredUsername
  );
  const profile = getProfileByUsername(usernameEntry.usernameKey);
  const user = toPublicUser(firebaseUser, usernameEntry, profile);

  return {
    user,
    profile,
    remembered: true,
  };
}

/**
 * Manages Firebase Authentication (email/password + Google OAuth), session
 * state via onAuthStateChanged, and the logged-in freelancer's profile state.
 * Passwords and auth tokens are never stored in localStorage by this app.
 */
export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState({
    user: null,
    profile: null,
    remembered: true,
  });
  const [isLoading, setIsLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setIsLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!firebaseUser) {
        setAuthState({ user: null, profile: null, remembered: true });
      } else {
        setAuthState((prev) => {
          const next = buildAuthState(firebaseUser);
          return {
            ...next,
            remembered: prev.user?.uid === firebaseUser.uid ? prev.remembered : true,
          };
        });
      }
      setIsLoading(false);
    });

    return unsubscribe;
  }, []);

  const register = useCallback(async (formValues) => {
    const errors = validateRegistrationInput(formValues);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }

    const trimmedName = formValues.fullName.trim();
    const trimmedUsername = formValues.username.trim();
    const normalizedEmail = normalizeEmail(formValues.email);

    if (isUsernameTakenLocally(trimmedUsername)) {
      return {
        ok: false,
        errors: {
          username: 'That username is already in use on this browser. Please choose another.',
        },
      };
    }

    if (!isFirebaseConfigured || !auth) {
      return { ok: false, formError: getUnconfiguredError() };
    }

    try {
      await setPersistence(auth, browserLocalPersistence);
      const credential = await createUserWithEmailAndPassword(
        auth,
        normalizedEmail,
        formValues.password
      );

      await updateProfile(credential.user, { displayName: trimmedName });
      const usernameEntry = saveUserMeta(credential.user.uid, trimmedUsername);
      const profile = getProfileByUsername(usernameEntry.usernameKey);
      const publicUser = toPublicUser(credential.user, usernameEntry, profile);

      setAuthState({
        user: publicUser,
        profile,
        remembered: true,
      });

      return { ok: true, account: publicUser, profile };
    } catch (error) {
      return {
        ok: false,
        formError: getFirebaseAuthErrorMessage(
          error,
          'Unable to create your account. Please try again.'
        ),
      };
    }
  }, []);

  const login = useCallback(async (formValues, rememberMe = true) => {
    const errors = validateLoginInput(formValues);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }

    if (!isFirebaseConfigured || !auth) {
      return { ok: false, formError: getUnconfiguredError() };
    }

    const normalizedEmail = normalizeEmail(formValues.email);

    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      const credential = await signInWithEmailAndPassword(
        auth,
        normalizedEmail,
        formValues.password
      );

      const next = buildAuthState(credential.user);
      setAuthState({ ...next, remembered: Boolean(rememberMe) });

      return { ok: true, account: next.user, profile: next.profile };
    } catch (error) {
      return {
        ok: false,
        formError: getFirebaseAuthErrorMessage(
          error,
          'Invalid email or password. Please try again.'
        ),
      };
    }
  }, []);

  const loginWithGoogle = useCallback(async (rememberMe = true) => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      return { ok: false, formError: getUnconfiguredError() };
    }

    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      const credential = await signInWithPopup(auth, googleProvider);
      const next = buildAuthState(credential.user);
      setAuthState({ ...next, remembered: Boolean(rememberMe) });

      return { ok: true, account: next.user, profile: next.profile };
    } catch (error) {
      return {
        ok: false,
        formError: getFirebaseAuthErrorMessage(
          error,
          'Unable to sign in with Google. Please try again.'
        ),
      };
    }
  }, []);

  const sendEmailSignInLink = useCallback(async (email) => {
    const errors = validateEmailInput(email);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }

    if (!isFirebaseConfigured || !auth) {
      return { ok: false, formError: getUnconfiguredError() };
    }

    const normalizedEmail = normalizeEmail(email);

    try {
      await sendSignInLinkToEmail(
        auth,
        normalizedEmail,
        getEmailLinkActionCodeSettings()
      );
      setPendingEmailForSignIn(normalizedEmail);
      return { ok: true, email: normalizedEmail };
    } catch (error) {
      return {
        ok: false,
        formError: getFirebaseAuthErrorMessage(
          error,
          'Unable to send the sign-in link. Please try again.'
        ),
      };
    }
  }, []);

  const checkIsEmailSignInLink = useCallback((url) => {
    if (!isFirebaseConfigured || !auth) return false;
    const targetUrl =
      url || (typeof window !== 'undefined' ? window.location.href : '');
    if (!targetUrl) return false;
    try {
      return isSignInWithEmailLink(auth, targetUrl);
    } catch {
      return false;
    }
  }, []);

  const completeEmailSignInLink = useCallback(
    async (email, url, rememberMe = true) => {
      const errors = validateEmailInput(email);
      if (Object.keys(errors).length > 0) {
        return { ok: false, errors };
      }

      if (!isFirebaseConfigured || !auth) {
        return { ok: false, formError: getUnconfiguredError() };
      }

      const targetUrl =
        url || (typeof window !== 'undefined' ? window.location.href : '');
      const normalizedEmail = normalizeEmail(email);

      try {
        await setPersistence(
          auth,
          rememberMe ? browserLocalPersistence : browserSessionPersistence
        );
        const credential = await signInWithEmailLink(
          auth,
          normalizedEmail,
          targetUrl
        );
        clearPendingEmailForSignIn();
        const next = buildAuthState(credential.user);
        setAuthState({ ...next, remembered: Boolean(rememberMe) });

        return { ok: true, account: next.user, profile: next.profile };
      } catch (error) {
        return {
          ok: false,
          formError: getFirebaseAuthErrorMessage(
            error,
            'Unable to complete email-link sign-in. Please request a new link.'
          ),
        };
      }
    },
    []
  );

  const resetPassword = useCallback(async (email) => {
    const errors = validateEmailInput(email);
    if (Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }

    if (!isFirebaseConfigured || !auth) {
      return { ok: false, formError: getUnconfiguredError() };
    }

    const normalizedEmail = normalizeEmail(email);

    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
      return { ok: true, email: normalizedEmail };
    } catch (error) {
      const code = error && typeof error === 'object' ? error.code : '';
      if (code === 'auth/user-not-found') {
        return {
          ok: false,
          formError: 'No account was found with this email address.',
        };
      }
      return {
        ok: false,
        formError: getFirebaseAuthErrorMessage(
          error,
          'Unable to send the password reset email. Please try again.'
        ),
      };
    }
  }, []);

  const logout = useCallback(async () => {
    if (isFirebaseConfigured && auth) {
      try {
        await signOut(auth);
      } catch {
        // Ensure local UI state clears even if signOut rejects
      }
    }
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

      // Keep Firebase displayName synced asynchronously if available
      if (auth?.currentUser && result.profile.fullName) {
        updateProfile(auth.currentUser, {
          displayName: result.profile.fullName,
        }).catch(() => {});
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
      isLoading,
      isFirebaseConfigured,
      isAuthenticated: Boolean(authState.user),
      isProfileComplete: Boolean(authState.profile?.isComplete),
      register,
      login,
      loginWithGoogle,
      sendEmailSignInLink,
      checkIsEmailSignInLink,
      completeEmailSignInLink,
      resetPassword,
      logout,
      saveProfile,
    }),
    [
      authState,
      isLoading,
      register,
      login,
      loginWithGoogle,
      sendEmailSignInLink,
      checkIsEmailSignInLink,
      completeEmailSignInLink,
      resetPassword,
      logout,
      saveProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Access authentication and freelancer profile state.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
