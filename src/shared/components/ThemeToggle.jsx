import React, { useState, useEffect } from 'react';
import './ThemeToggle.css';

// Light/dark switch for the app screens. It writes the same saved choice the
// landing page uses; App.jsx listens for 'sortly-theme' and toggles html.app-dark.
const THEME_KEY = 'sortly-landing-theme';
const readDark = () => {
  try { return localStorage.getItem(THEME_KEY) === 'dark'; } catch { return false; }
};

const ThemeToggle = () => {
  const [dark, setDark] = useState(readDark);

  useEffect(() => {
    const sync = () => setDark(readDark());
    window.addEventListener('sortly-theme', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('sortly-theme', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggle = () => {
    try { localStorage.setItem(THEME_KEY, dark ? 'light' : 'dark'); } catch { /* storage unavailable */ }
    window.dispatchEvent(new Event('sortly-theme'));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={dark}
      className="theme-toggle-btn"
    >
      <span className="material-symbols-outlined theme-toggle-icon">{dark ? 'light_mode' : 'dark_mode'}</span>
    </button>
  );
};

export default ThemeToggle;
