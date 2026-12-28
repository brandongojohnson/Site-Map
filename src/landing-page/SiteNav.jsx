import React, { useEffect, useRef, useState } from 'react';
import SiteStartMenu, { ToolItems } from './SiteStartMenu';
import SortlyLogo from '../shared/components/SortlyLogo';

// Sticky header: wordmark, a Product menu and section links, then Log in, Book a demo and the
// Start for free menu. Collapses to a menu button on narrow screens.
const LINKS = [
  ['How it works', 'how'],
  ['Use cases', 'use-cases'],
  ['Pricing', 'pricing'],
  ['FAQ', 'faq'],
];

const Icon = ({ name }) => <span className="material-symbols-outlined" aria-hidden="true" data-icon={name}>{name}</span>;

const SiteNav = ({ dark, onToggleTheme, user, onLogin, onSignOut, onStart }) => {
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const timer = useRef(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const close = () => { setMenu(false); setMobile(false); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const wide = window.matchMedia('(min-width: 961px)');
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', close);
    return () => { window.removeEventListener('keydown', onKey); wide.removeEventListener('change', close); clearTimeout(timer.current); };
  }, []);

  // a soft shadow appears under the header once the page has scrolled
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobile) return undefined;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [mobile]);

  const hold = () => clearTimeout(timer.current);
  const release = () => { hold(); timer.current = setTimeout(() => setMenu(false), 140); };
  const pick = (target) => { setMenu(false); setMobile(false); onStart(target); };
  const closeAll = () => { setMenu(false); setMobile(false); };

  const account = user
    ? <button type="button" className="ps-signin" onClick={() => { closeAll(); onSignOut(); }}>Sign out</button>
    : <a className="ps-signin" href="/login" onClick={(e) => { closeAll(); onLogin(e); }}>Log in</a>;

  return (
    <header className={`ps-header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="ps-header-in">
        <a className="ps-logo" href="#top" aria-label="PageSort" onClick={closeAll}><SortlyLogo /></a>

        <nav className="ps-nav" aria-label="Main">
          <div className="ps-nav-item" onMouseEnter={() => { hold(); setMenu(true); }} onMouseLeave={release}>
            <button type="button" className={`ps-nav-link${menu ? ' is-open' : ''}`} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((o) => !o)}>
              Product <Icon name="expand_more" />
            </button>
            {menu && <div className="ps-menu" role="menu"><ToolItems onPick={pick} /></div>}
          </div>
          {LINKS.map(([label, id]) => <a key={id} className="ps-nav-link" href={`#${id}`}>{label}</a>)}
        </nav>

        <div className="ps-actions">
          {account}
          <a className="ps-btn ps-btn--outline ps-hide-sm" href="#contact">Book a demo</a>
          <span className="ps-hide-sm">
            <SiteStartMenu label={user ? 'Get started' : 'Start for free'} align="right" onSelect={onStart} />
          </span>
          <button type="button" className="ps-icon-btn" onClick={onToggleTheme} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
            <Icon name={dark ? 'light_mode' : 'dark_mode'} />
          </button>
          <button type="button" className="ps-icon-btn ps-burger" onClick={() => setMobile((o) => !o)} aria-expanded={mobile} aria-label="Menu">
            <Icon name={mobile ? 'close' : 'menu'} />
          </button>
        </div>
      </div>

      {mobile && (
        <nav className="ps-mobile" aria-label="Main">
          {['editor', 'cardsort', 'treetest'].map((t) => (
            <button key={t} type="button" className="ps-mobile-btn" onClick={() => pick(t)}>
              {{ editor: 'Sitemap', cardsort: 'Card Sort', treetest: 'Tree Test' }[t]}<Icon name="arrow_forward" />
            </button>
          ))}
          {LINKS.map(([label, id]) => <a key={id} href={`#${id}`} onClick={closeAll}>{label}<Icon name="arrow_forward" /></a>)}
          {user
            ? <button type="button" className="ps-mobile-btn" onClick={() => { closeAll(); onSignOut(); }}>Sign out</button>
            : <a href="/login" onClick={(e) => { closeAll(); onLogin(e); }}>Log in<Icon name="arrow_forward" /></a>}
          <a className="ps-btn ps-btn--outline" href="#contact" onClick={closeAll}>Book a demo</a>
          <button type="button" className="ps-btn ps-btn--primary" onClick={() => pick('editor')}>{user ? 'Get started' : 'Start for free'}</button>
        </nav>
      )}
    </header>
  );
};

export default SiteNav;
