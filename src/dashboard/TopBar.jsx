import React from 'react';
import AccountBadge from '../shared/components/AccountBadge';
import ThemeToggle from '../shared/components/ThemeToggle';
import AppTabs from '../shared/components/AppTabs';
import './TopBar.css';

// Floats above the canvas/content rather than sitting in normal flow, so it
// can be reused as-is on the Dashboard/Templates pages (right edge at the
// viewport edge) and on the Editor (right edge pulled in via `style` while
// the node properties panel is open, so it never overlaps that panel).
const TopBar = ({ onNavigate, style }) => (
  <header className="top-bar" style={style}>
    <AppTabs active="studio" onNavigate={onNavigate} />
    <div className="top-bar-actions">
      <ThemeToggle />
      <AccountBadge />
    </div>
  </header>
);

export default TopBar;
