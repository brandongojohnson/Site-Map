import React, { useEffect, useRef, useState } from 'react';
import {
  useAuth,
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
  resetPassword,
} from '../card-sort/useAuth';
import SortlyLogo from '../shared/components/SortlyLogo';
import { PRO_PRICE, UPGRADE_HREF, UPGRADE_LABEL } from '../shared/plan';
import './AuthPage.css';

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84c-.21 1.13-.84 2.08-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
    <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
    <path fill="#FBBC05" d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33z" />
    <path fill="#EA4335" d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.59-2.59C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
  </svg>
);

const ERRORS = {
  'auth/email-already-in-use': 'That email already has an account. Log in instead.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/invalid-credential': 'That email and password don’t match.',
  'auth/wrong-password': 'That email and password don’t match.',
  'auth/user-not-found': 'That email and password don’t match.',
  'auth/too-many-requests': 'Too many attempts. Wait a moment and try again.',
  'auth/network-request-failed': 'Network problem. Check your connection and try again.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups and try again.',
  'auth/operation-not-allowed': 'Email sign-up isn’t switched on yet. Continue with Google for now.',
};
const messageFor = (err) => ERRORS[err?.code] || 'Something went wrong. Please try again.';

const savedThemeIsLight = () => {
  try { return localStorage.getItem('sortly-landing-theme') !== 'dark'; } catch { return true; } // light unless dark was chosen
};

// Registration and login, as a modal over the landing page (/signup and /login open it).
// Sign-up is two steps: create the account, then pick a plan. Logging in (or signing up
// with a Google account that already exists) goes straight to the app.
const AuthPage = ({ mode, onSwitchMode, onDone, onClose }) => {
  const signup = mode === 'signup';
  const { user } = useAuth();
  const [step, setStep] = useState('account');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Already signed in when the page opened: nothing to do here. Not while one of
  // our own sign-ins is running, which decides for itself where to go next.
  const started = useRef(false);
  useEffect(() => {
    if (user && !started.current) onDone();
  }, [user, onDone]);

  // Escape closes, and the page behind doesn't scroll while the modal is up.
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const run = async (action) => {
    if (busy) return;
    started.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { isNewUser } = await action();
      if (signup && isNewUser) {
        setStep('plan');
        setBusy(false);
      } else {
        onDone();
      }
    } catch (err) {
      console.error('Sign-in failed:', err);
      started.current = false;
      setError(messageFor(err));
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      if (signup) {
        await signUpWithEmail(name.trim(), email.trim(), password);
        return { isNewUser: true };
      }
      await signInWithEmail(email.trim(), password);
      return { isNewUser: false };
    });
  };

  const forgot = async () => {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError('Enter your email first, then choose “Forgot password?”.');
      return;
    }
    try {
      await resetPassword(email.trim());
      setNotice('If that email has an account, a reset link is on its way.');
    } catch (err) {
      setError(messageFor(err));
    }
  };

  const switchTo = (next) => (e) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    onSwitchMode(next);
  };

  const closeButton = (
    <button type="button" className="auth-page-close" aria-label="Close" onClick={onClose}>
      <span className="material-symbols-outlined">close</span>
    </button>
  );

  return (
    <div
      className={`auth-page${savedThemeIsLight() ? ' is-light' : ''}`}
      role="presentation"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {step === 'account' ? (
        <div className="auth-page-card" role="dialog" aria-modal="true" aria-label={signup ? 'Sign up' : 'Log in'}>
          {closeButton}
          <SortlyLogo className="auth-page-logo" />
          {signup && <p className="auth-page-step">Step 1 of 2</p>}
          <h1 className="auth-page-title">{signup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="auth-page-subtitle">
            {signup
              ? 'Try each service once for free: one sitemap, one card sort, one tree test.'
              : 'Log in to get back to your sitemaps and studies.'}
          </p>

          <button
            type="button"
            className="auth-page-google"
            disabled={busy}
            onClick={() => run(signInWithGoogle)}
          >
            <GoogleIcon />
            Continue with Google
          </button>

          <div className="auth-page-or"><span>or</span></div>

          <form onSubmit={submit} className="auth-page-form">
            {signup && (
              <label>
                <span>Name</span>
                <input type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
              </label>
            )}
            <label>
              <span>Email</span>
              <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label>
              <span>Password</span>
              <input
                type="password"
                autoComplete={signup ? 'new-password' : 'current-password'}
                required
                minLength={signup ? 6 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {!signup && (
              <button type="button" className="auth-page-forgot" onClick={forgot}>Forgot password?</button>
            )}
            {error && <p className="auth-page-error" role="alert">{error}</p>}
            {notice && <p className="auth-page-notice" role="status">{notice}</p>}
            <button type="submit" className="auth-page-submit" disabled={busy}>
              {busy ? 'One moment…' : signup ? 'Create account' : 'Log in'}
            </button>
          </form>

          <p className="auth-page-switch">
            {signup ? (
              <>Already have an account? <a href="/login" onClick={switchTo('login')}>Log in</a></>
            ) : (
              <>New to PageSort? <a href="/signup" onClick={switchTo('signup')}>Sign up</a></>
            )}
          </p>
        </div>
      ) : (
        <div className="auth-page-card auth-page-card--wide" role="dialog" aria-modal="true" aria-label="Choose your plan">
          {closeButton}
          <SortlyLogo className="auth-page-logo" />
          <p className="auth-page-step">Step 2 of 2</p>
          <h1 className="auth-page-title">Choose your plan</h1>
          <p className="auth-page-subtitle">Start with your free sessions. You can upgrade at any time.</p>

          <div className="auth-page-plans">
            <div className="auth-page-plan">
              <h2>Free</h2>
              <p className="auth-page-price">$0</p>
              <ul>
                <li>1 sitemap session, up to 50 pages</li>
                <li>1 card sort session</li>
                <li>1 tree test session</li>
                <li>Up to 30 participants per study</li>
              </ul>
              <button type="button" className="auth-page-submit" onClick={onDone}>Start for free</button>
            </div>
            <div className="auth-page-plan auth-page-plan--pro">
              <h2>Professional</h2>
              <p className="auth-page-price">{PRO_PRICE}<small> / seat / month</small></p>
              <ul>
                <li>Unlimited sitemaps and pages</li>
                <li>Unlimited card sorts and tree tests</li>
                <li>Unlimited participants</li>
                <li>Sitemap export</li>
              </ul>
              <a className="auth-page-upgrade" href={UPGRADE_HREF}>{UPGRADE_LABEL}</a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuthPage;
