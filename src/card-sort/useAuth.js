import { useState, useEffect } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  getAdditionalUserInfo,
} from 'firebase/auth';
import { auth, googleProvider } from '../config/firebase';

// undefined while the initial auth state is resolving, null when signed out.
export const useAuth = () => {
  const [user, setUser] = useState(undefined);
  const [authError, setAuthError] = useState(null);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  return { user, authError, clearAuthError: () => setAuthError(null) };
};

// Popup, not redirect: a prior attempt at signInWithRedirect resolved
// getRedirectResult to null even after a full, successful Google sign-in —
// the session wasn't surviving the redirect handoff back to the app in this
// environment. Popup keeps the app's own page alive throughout, so there's
// no handoff for the session to get lost in.
//
// Trade-off: Chrome's Cross-Origin-Opener-Policy can make signInWithPopup
// report auth/popup-closed-by-user even when the popup actually completed
// sign-in successfully. Rather than surface that as an error immediately,
// give onAuthStateChanged a moment to catch up and only treat it as a real
// failure if there's still no signed-in user after that.
//
// Resolves to { isNewUser }.
export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { isNewUser: !!getAdditionalUserInfo(result)?.isNewUser };
  } catch (err) {
    if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
      await new Promise((resolve) => setTimeout(resolve, 700));
      if (auth.currentUser) {
        const { creationTime, lastSignInTime } = auth.currentUser.metadata || {};
        return { isNewUser: !!creationTime && creationTime === lastSignInTime };
      }
    }
    throw err;
  }
};

export const signUpWithEmail = async (name, email, password) => {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  // The account exists at this point; a failed name update shouldn't look like a failed sign-up.
  if (name) await updateProfile(user, { displayName: name }).catch(() => {});
};

export const signInWithEmail = (email, password) => signInWithEmailAndPassword(auth, email, password);

export const resetPassword = (email) => sendPasswordResetEmail(auth, email);

export const signOutUser = () => signOut(auth);
