import React, { useEffect, useRef, useState } from 'react';

// The three tools, shared by the "Start for free" menu, the Product menu and the footer.
export const TOOLS = [
  { target: 'editor', icon: 'account_tree', title: 'Sitemap', desc: 'Plan site structure on a visual canvas.' },
  { target: 'cardsort', icon: 'style', title: 'Card Sort', desc: 'See how people group your content.' },
  { target: 'treetest', icon: 'alt_route', title: 'Tree Test', desc: 'Check that people can find their way.' },
];

export const ToolItems = ({ onPick }) => TOOLS.map((t) => (
  <button key={t.target} type="button" role="menuitem" className="ps-menu-item" onClick={() => onPick(t.target)}>
    <span className="ps-menu-icon"><span className="material-symbols-outlined" aria-hidden="true">{t.icon}</span></span>
    <span>
      <span className="ps-menu-title">{t.title}</span>
      <span className="ps-menu-desc">{t.desc}</span>
    </span>
  </button>
));

// A button that opens a small menu of the three tools.
const SiteStartMenu = ({ label, onSelect, align = 'left', className = 'ps-btn ps-btn--primary' }) => {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div ref={wrap} className="ps-startwrap">
      <button type="button" className={className} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label}
        <span className="material-symbols-outlined" aria-hidden="true">expand_more</span>
      </button>
      {open && (
        <div className={`ps-menu${align === 'right' ? ' ps-menu--right' : ''}`} role="menu">
          <ToolItems onPick={(t) => { setOpen(false); onSelect(t); }} />
        </div>
      )}
    </div>
  );
};

export default SiteStartMenu;
