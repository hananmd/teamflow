import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../config/firebase';
import { setTokenProvider } from '../services/apiClient';
import { syncUserProfile } from '../services/authService';

export const AuthContext = createContext(null);

export function mapFirebaseAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase. Check your connection.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading');
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authError, setAuthError] = useState(null);
  const pendingDisplayNameRef = useRef(null);
  const isRegisteringRef = useRef(false);

  const provisionBackendProfile = useCallback(async (user, signal) => {
    const desiredName = pendingDisplayNameRef.current || user.displayName || null;
    const syncedProfile = await syncUserProfile(desiredName, signal);
    pendingDisplayNameRef.current = null;
    setProfile(syncedProfile);
    setAuthError(null);
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setTokenProvider(null);
      setStatus('unauthenticated');
      setAuthError('Firebase is not configured. Check your frontend/.env values.');
      return undefined;
    }

    setTokenProvider(async () => {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        return null;
      }
      return currentUser.getIdToken();
    });

    const controller = new AbortController();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setFirebaseUser(null);
        setProfile(null);
        setAuthError(null);
        setStatus('unauthenticated');
        return;
      }

      setFirebaseUser(user);
      setAuthError(null);

      if (isRegisteringRef.current) {
        return;
      }

      try {
        await provisionBackendProfile(user, controller.signal);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }
        setProfile(null);
        setAuthError(err.message || 'Failed to sync your user profile with the server.');
      } finally {
        if (!controller.signal.aborted) {
          setStatus('authenticated');
        }
      }
    });

    return () => {
      controller.abort();
      unsubscribe();
      setTokenProvider(null);
    };
  }, [provisionBackendProfile]);

  const login = useCallback(async (email, password) => {
    if (!auth) {
      throw new Error('Firebase Authentication is not configured.');
    }
    try {
      setAuthError(null);
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }, []);

  const register = useCallback(
    async (name, email, password) => {
      if (!auth) {
        throw new Error('Firebase Authentication is not configured.');
      }

      const trimmedName = name.trim();
      pendingDisplayNameRef.current = trimmedName;
      isRegisteringRef.current = true;

      try {
        setAuthError(null);
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(credential.user, { displayName: trimmedName });
        setFirebaseUser(credential.user);
        await provisionBackendProfile(credential.user);
        setStatus('authenticated');
      } catch (err) {
        pendingDisplayNameRef.current = null;
        if (err?.code?.startsWith('auth/')) {
          throw new Error(mapFirebaseAuthError(err));
        }
        throw err;
      } finally {
        isRegisteringRef.current = false;
      }
    },
    [provisionBackendProfile]
  );

  const logout = useCallback(async () => {
    if (!auth) {
      return;
    }
    pendingDisplayNameRef.current = null;
    await signOut(auth);
  }, []);

  const retrySync = useCallback(async () => {
    if (!auth?.currentUser) {
      return;
    }
    setAuthError(null);
    try {
      await provisionBackendProfile(auth.currentUser);
    } catch (err) {
      setAuthError(err.message || 'Failed to sync your user profile with the server.');
    }
  }, [provisionBackendProfile]);

  const value = {
    status,
    firebaseUser,
    profile,
    authError,
    login,
    register,
    logout,
    retrySync,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
