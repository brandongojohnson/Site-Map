import React, { useEffect, useRef, useState } from 'react';
import './GetStartedMenu.css';

// Same destinations as the landing page's Get started dropdown — lets
// someone already inside one section (Card Sort, Tree Test, or Sitemap)
// jump straight to another without backing out to the dashboard first.
const START_OPTIONS = [
  { target: 'editor', icon: 'account_tree', label: 'Sitemap', desc: 'Start building a sitemap' },
  { target: 'cardsort', icon: 'style', label: 'Card Sort', desc: 'Start a sorting study' },
  { target: 'treetest', icon: 'alt_route', label: 'Tree Test', desc: 'Start a tree test' },
];

const GetStartedMenu = ({ onNavigate }) => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const itemRefs = useRef([]);

  // first item highlighted on open; Escape closes; arrow keys move through the list
  useEffect(() => {
    if (!open) return undefined;
    setActive(0);
    itemRefs.current[0]?.focus();
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const onMenuKey = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const n = START_OPTIONS.length;
    const next = e.key === 'ArrowDown' ? (active + 1) % n : (active - 1 + n) % n;
    setActive(next);
    itemRefs.current[next]?.focus();
  };

  return (
    <div className="get-started-menu">
      <button onClick={() => setOpen((o) => !o)} className="get-started-menu-btn" aria-haspopup="menu" aria-expanded={open}>
        Get started
        <span className={`material-symbols-outlined get-started-menu-btn-icon ${open ? 'is-open' : ''}`}>
          expand_more
        </span>
      </button>

      {open && (
        <>
          <button
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="get-started-menu-overlay"
          />
          <div className="get-started-menu-panel" role="menu" onKeyDown={onMenuKey}>
            {START_OPTIONS.map((opt, i) => (
              <button
                key={opt.target}
                ref={(el) => { itemRefs.current[i] = el; }}
                role="menuitem"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => {
                  setOpen(false);
                  onNavigate(opt.target);
                }}
                className={`get-started-menu-item ${active === i ? 'is-active' : ''}`}
              >
                <span className="get-started-menu-item-icon">
                  <span className="material-symbols-outlined">{opt.icon}</span>
                </span>
                <span>
                  <span className="get-started-menu-item-label">{opt.label}</span>
                  <span className="get-started-menu-item-desc">{opt.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default GetStartedMenu;
