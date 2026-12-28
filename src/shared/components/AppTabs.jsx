import React from 'react';
import './AppTabs.css';

// Top tabs (open one bold + underlined) for moving between the three apps once you're inside the product.
// `target`s are the ones App.jsx's navigate() understands, and the `href`s mirror its
// VIEW_PATHS, so Ctrl/Cmd-click and "open in new tab" still work.
const TABS = [
  { target: 'studio', href: '/sitemap', icon: 'account_tree', label: 'Sitemap' },
  { target: 'cardsort', href: '/card-sort', icon: 'style', label: 'Card Sort' },
  { target: 'treetest', href: '/tree-test', icon: 'alt_route', label: 'Tree Test' },
];

const AppTabs = ({ active, onNavigate }) => (
  <nav className="app-tabs" aria-label="Apps">
    {TABS.map(({ target, href, icon, label }) => {
      const isActive = target === active;
      return (
        <a
          key={target}
          href={href}
          title={label}
          aria-current={isActive ? 'page' : undefined}
          className={`app-tabs-tab${isActive ? ' is-active' : ''}`}
          onClick={(e) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            if (!isActive) onNavigate(target);
          }}
        >
          <span className="material-symbols-outlined app-tabs-icon" aria-hidden="true">{icon}</span>
          <span className="app-tabs-label" data-label={label}>{label}</span>
        </a>
      );
    })}
  </nav>
);

export default AppTabs;
