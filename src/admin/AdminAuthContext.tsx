import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  browserLocalPersistence,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

interface AdminAuthState {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  authError: string | null;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthState | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const verifyAdminAccess = async (firebaseUser: User): Promise<boolean> => {
    if (
      firebaseUser.email?.toLowerCase() === 'rakib.valentine@gmail.com' &&
      firebaseUser.emailVerified
    ) {
      return true;
    }
    const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
    return adminDoc.exists();
  };

  useEffect(() => {
    void setPersistence(auth, browserLocalPersistence).catch(() => {});

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);

      if (!firebaseUser) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      try {
        const allowed = await verifyAdminAccess(firebaseUser);
        if (allowed) {
          setIsAdmin(true);
        } else {
          setIsAdmin(false);
          setAuthError(
            `This account (UID: ${firebaseUser.uid}) does not have studio administrator privileges (missing admins/{uid} record).`
          );
        }
      } catch {
        setIsAdmin(false);
        setAuthError('Unable to verify administrator privileges.');
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    await setPersistence(auth, browserLocalPersistence);
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const allowed = await verifyAdminAccess(cred.user);
    if (!allowed) {
      await signOut(auth);
      throw new Error(
        `Access denied: UID "${cred.user.uid}" is not registered in the Firestore admins collection.`
      );
    }
    setIsAdmin(true);
  };

  const loginWithGoogle = async () => {
    setAuthError(null);
    await setPersistence(auth, browserLocalPersistence);
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    const allowed = await verifyAdminAccess(cred.user);
    if (!allowed) {
      await signOut(auth);
      throw new Error(
        `Access denied: UID "${cred.user.uid}" is not registered in the Firestore admins collection.`
      );
    }
    setIsAdmin(true);
  };

  const requestPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async () => {
    await signOut(auth);
    setIsAdmin(false);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        isAdmin,
        loading,
        authError,
        loginWithEmail,
        loginWithGoogle,
        requestPasswordReset,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthState {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
