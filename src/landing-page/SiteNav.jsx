import React, { useEffect, useRef, useState } from 'react';
import StrataStartMenu from './StrataStartMenu';
import SortlyLogo from '../shared/components/SortlyLogo';

// Full-width navbar, matching the Brandon-UXFirm site: wordmark, centred links (Features
// opens a menu panel), theme toggle and an arrow-chip CTA. Once scrolled it becomes a
// floating frosted pill, and it collapses to a full-screen menu on phones.

const CLOSE_DELAY = 160;

const FEATURES = [
  { target: 'editor', icon: 'account_tree', title: 'Sitemap', desc: 'Plan site structure on a visual canvas.' },
  { target: 'cardsort', icon: 'style', title: 'Card Sort', desc: 'See how people group your content.' },
  { target: 'treetest', icon: 'alt_route', title: 'Tree Test', desc: 'Check that people can find their way.' },
];

const Icon = ({ name }) => <span className="material-symbols-outlined" aria-hidden="true">{name}</span>;

const Chip = () => <span className="sn__chip" aria-hidden="true"><Icon name="arrow_forward" /></span>;

/** `links` is [[label, sectionId]]; the one with id 'features' gets the menu panel. */
const SiteNav = ({ links, light, onToggleTheme, user, onLogin, onSignOut, onStart }) => {
  const [atTop, setAtTop] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeTimer = useRef(0);
  const pointer = useRef('');

  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY <= 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 861px)');
    const close = () => { setPanelOpen(false); setMobileOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    desktop.addEventListener('change', close);
    return () => {
      window.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', close);
      clearTimeout(closeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const keepOpen = () => clearTimeout(closeTimer.current);
  const closeSoon = () => {
    keepOpen();
    closeTimer.current = setTimeout(() => setPanelOpen(false), CLOSE_DELAY);
  };
  const closeAll = () => { setPanelOpen(false); setMobileOpen(false); };
  const start = (target) => { closeAll(); onStart(target); };

  // a mouse has already opened the panel by hovering; touch and keyboard toggle it
  const onTriggerClick = () => {
    setPanelOpen((open) => (pointer.current === 'mouse' ? true : !open));
    pointer.current = '';
  };

  const account = user
    ? <button type="button" className="sn__link" onClick={() => { closeAll(); onSignOut(); }}>Sign out</button>
    : <a className="sn__link" href="#" onClick={(e) => { closeAll(); onLogin(e); }}>Log in</a>;

  const cta = (className) => (
    <StrataStartMenu align="right" chevron={false} onSelect={start} className={`sn__cta ${className}`}>
      <span>{user ? 'Get started' : 'Start for free'}</span>
      <Chip />
    </StrataStartMenu>
  );

  // the pill keeps its shape when the menu panel opens; the full-width bar turns solid instead
  const pill = !atTop && !mobileOpen;
  const solid = mobileOpen || (panelOpen && atTop);

  return (
    <>
      <div className={`sn__scrim${panelOpen ? ' is-shown' : ''}`} onClick={() => setPanelOpen(false)} />
      <header
        className={`sn${solid ? ' sn--solid' : ''}${pill ? ' sn--pill' : ''}`}
        onMouseEnter={keepOpen}
        onMouseLeave={closeSoon}
        onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setPanelOpen(false); }}
      >
        <div className="sn__bar">
          <a className="sn__logo" href="#product" onClick={closeAll} aria-label="PageSort"><SortlyLogo /></a>

          <nav className="sn__links" aria-label="Main">
            {links.map(([label, id]) => (id === 'features' ? (
              <button
                key={id}
                type="button"
                className={`sn__link${panelOpen ? ' is-open' : ''}`}
                aria-expanded={panelOpen}
                onPointerDown={(e) => { pointer.current = e.pointerType; }}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') setPanelOpen(true); }}
                onClick={onTriggerClick}
              >
                {label}
                <Icon name="expand_more" />
              </button>
            ) : (
              <a key={id} className="sn__link" href={`#${id}`} onPointerEnter={() => setPanelOpen(false)}>{label}</a>
            )))}
          </nav>

          <div className="sn__actions">
            <button
              type="button"
              className="sn__icon-btn"
              onClick={() => onToggleTheme()}
              aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-pressed={light}
            >
              <Icon name={light ? 'dark_mode' : 'light_mode'} />
            </button>
            <span className="sn__account">{account}</span>
            {cta('sn__cta--bar')}
            <button
              type="button"
              className="sn__icon-btn sn__burger"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label="Menu"
            >
              <Icon name={mobileOpen ? 'close' : 'menu'} />
            </button>
          </div>
        </div>

        {panelOpen && (
          <div className="sn__panel">
            <div className="sn__intro">
              <p className="sn__eyebrow">Features</p>
              <p className="sn__blurb">Plan, sort and test your information architecture in one workspace.</p>
              <a className="sn__all" href="#features" onClick={closeAll}>See all features <Icon name="arrow_forward" /></a>
            </div>
            <div className="sn__grid">
              {FEATURES.map((f) => (
                <button key={f.target} type="button" className="sn__entry" onClick={() => start(f.target)}>
                  <span className="sn__entry-icon"><Icon name={f.icon} /></span>
                  <span>
                    <span className="sn__entry-title">{f.title}</span>
                    <span className="sn__entry-desc">{f.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {mobileOpen && (
          <nav className="sn__mobile" aria-label="Main">
            {links.map(([label, id]) => (
              <a key={id} className="sn__mobile-link" href={`#${id}`} onClick={closeAll}>
                {label}
                <Icon name="arrow_forward" />
              </a>
            ))}
            <div className="sn__mobile-account">{account}</div>
            {cta('sn__cta--block')}
          </nav>
        )}
      </header>
    </>
  );
};

export default SiteNav;
