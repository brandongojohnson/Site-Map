import React, { useEffect, useRef, useState } from 'react';

// Line-art mockups for the landing page, drawn in the same ink as the text so they follow the theme.
// The hero composition (sitemap window, card-sort and tree-test "phones", status card) and the four
// step illustrations (Map, Sort, Test, Ship) all live here.

const Icon = ({ name }) => <span className="material-symbols-outlined" aria-hidden="true" data-icon={name}>{name}</span>;

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// A number that counts up from zero the first time it scrolls into view. It renders the final value
// without animating when motion is reduced (or IntersectionObserver is missing).
export const CountUp = ({ to, decimals = 0, suffix = '', duration = 1300 }) => {
  const animate = typeof IntersectionObserver !== 'undefined' && !reducedMotion();
  const [value, setValue] = useState(animate ? 0 : to);
  const ref = useRef(null);
  useEffect(() => {
    if (!animate) return undefined;
    const el = ref.current;
    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / duration);
        setValue(to * (1 - (1 - p) ** 3)); // ease-out
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [animate, to, duration]);
  return <span ref={ref}>{value.toFixed(decimals)}{suffix}</span>;
};
const Tick = ({ green }) => <span className={`ps-check${green ? ' ps-check--green' : ''}`}><Icon name="check" /></span>;

// ---- the sitemap tree ----
const NODES = [
  { id: 'home', label: 'Home', x: 210, y: 6, w: 100 },
  { id: 'product', label: 'Product', x: 40, y: 76, w: 100 },
  { id: 'pricing', label: 'Pricing', x: 210, y: 76, w: 100 },
  { id: 'docs', label: 'Docs', x: 380, y: 76, w: 100 },
  { id: 'sitemaps', label: 'Sitemaps', x: 0, y: 146, w: 92 },
  { id: 'sorts', label: 'Card sorts', x: 100, y: 146, w: 92 },
  { id: 'guides', label: 'Guides', x: 338, y: 146, w: 84 },
  { id: 'api', label: 'API', x: 430, y: 146, w: 84 },
];
const EDGES = [['home', 'product'], ['home', 'pricing'], ['home', 'docs'], ['product', 'sitemaps'], ['product', 'sorts'], ['docs', 'guides'], ['docs', 'api']];
const H = 30;
const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));

const edgePath = (from, to) => {
  const a = byId[from], b = byId[to];
  const x1 = a.x + a.w / 2, y1 = a.y + H, x2 = b.x + b.w / 2, y2 = b.y;
  const mid = y1 + (y2 - y1) / 2;
  return `M${x1} ${y1} V${mid} H${x2} V${y2}`;
};

// `lit`: ids drawn highlighted; `animated`: nodes light up in turn while the cursor visits them
export const TreeSvg = ({ lit = [], animated = false, draw = false, className = '' }) => (
  <svg className={`${className}${draw ? ' ps-tree--draw' : ''}`} viewBox="-4 0 528 184" role="img" aria-label="A sitemap: Home with Product, Pricing and Docs below it">
    {EDGES.map(([a, b], i) => <path key={a + b} className="ps-edge" pathLength="1" style={{ '--i': i }} d={edgePath(a, b)} />)}
    {NODES.map((n, i) => {
      const anim = animated ? { pricing: 'b', product: 'a', docs: 'c' }[n.id] : null;
      return (
        <g key={n.id} style={{ '--i': i }} className={`ps-node${lit.includes(n.id) ? ' is-on' : ''}${anim ? ` ps-node--${anim}` : ''}`}>
          <rect x={n.x} y={n.y} width={n.w} height={H} rx="7" />
          <text x={n.x + n.w / 2} y={n.y + H / 2 + 0.5}>{n.label}</text>
        </g>
      );
    })}
    {animated && (
      <g className="ps-cursor"><path d="M0 0 L0 16 L4.4 12.2 L7.2 18.6 L9.8 17.5 L7 11.2 L12.6 11.2 Z" /></g>
    )}
  </svg>
);

// ---- hero ----
export const HeroIllustration = () => (
  <div className="ps-ill ps-ill-hero" aria-hidden="true">
    <div className="ps-ill-win">
      <div className="ps-ill-bar"><i /><i /><i /><b /></div>
      <TreeSvg className="ps-ill-tree" animated />
    </div>

    <div className="ps-phone ps-phone--sort">
      <span className="ps-mini-label">Sort the cards into groups</span>
      <div className="ps-mini-group"><span>Billing</span><div className="ps-mini-card">Plans</div><div className="ps-mini-card">Invoices</div></div>
      <div className="ps-mini-group"><span>Help</span><div className="ps-mini-card">Docs</div></div>
      <div className="ps-mini-card ps-mini-card--drag">FAQ</div>
    </div>

    <div className="ps-phone ps-phone--test">
      <span className="ps-mini-label">Task 2 of 5</span>
      <div className="ps-mini-card" style={{ border: 0, padding: 0, fontSize: 11, lineHeight: 1.4 }}>Where would you find your invoices?</div>
      {['Account', 'Billing', 'Invoices'].map((s) => (
        <div key={s} className="ps-mini-card" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Tick />{s}</div>
      ))}
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
        <span className="ps-mini-label">92% found it directly</span>
        <div className="ps-bar ps-bar--loop"><i style={{ width: '92%' }} /></div>
      </div>
    </div>

    <div className="ps-statcard">
      <div className="ps-statcard-head">
        <span className="ps-statcard-path ps-mono">.pagesort/</span>
        <span className="ps-status">
          <span><i className="ps-spin" />Running</span>
          <span><Icon name="check" />Passed</span>
        </span>
      </div>
      <div className="ps-rows">
        <div className="ps-row ps-row--1"><Icon name="check" /><span className="ps-mono">homepage.sitemap</span></div>
        <div className="ps-row ps-row--2"><Icon name="check" /><span className="ps-mono">pricing.cardsort</span></div>
        <div className="ps-row ps-row--3"><Icon name="check" /><span className="ps-mono">docs.treetest</span></div>
      </div>
      <div className="ps-statcard-body">
        Sort 24 cards into groups, then check that <mark>92%</mark> of people find <mark>Pricing</mark> in under 10 seconds.
      </div>
    </div>
  </div>
);

// ---- steps ----
export const MapArt = () => (
  <div className="ps-panel">
    <div className="ps-panel-title"><span className="ps-mono">Acme_Global_IA_v4.spatial</span><span>100%</span></div>
    <TreeSvg lit={['pricing']} draw />
    <div className="ps-floatcard"><strong>Rebalanced 3 nodes</strong>in 4.2 ms · 0 orphan pages</div>
  </div>
);

const MATRIX = [1, .2, .15, .8, .3, .2, 1, .7, .1, .25, .15, .7, 1, .15, .6, .8, .1, .15, 1, .2, .3, .25, .6, .2, 1];
export const SortArt = () => (
  <div className="ps-panel">
    <div className="ps-panel-title"><span>Card sort · 46 sorts</span><span>Open</span></div>
    <div className="ps-sortgrid">
      <div className="ps-mini-group"><span>Billing</span><div className="ps-mini-card">Plans</div><div className="ps-mini-card ps-mini-card--shift">Invoices</div></div>
      <div className="ps-mini-group"><span>Account</span><div className="ps-mini-card">Settings</div><div className="ps-mini-card">SSO &amp; Security</div></div>
    </div>
    <div className="ps-matrix" aria-hidden="true">{MATRIX.map((o, i) => <i key={i} style={{ '--o': o, '--i': i }} />)}</div>
    <div className="ps-floatcard"><strong>94% consensus</strong>Billing History grouped with Settings.</div>
  </div>
);

export const TestArt = () => (
  <div className="ps-panel">
    <div className="ps-panel-title"><span>Task: find your invoices</span><span>30 participants</span></div>
    <div className="ps-stats">
      <div className="ps-stat"><b><CountUp to={94.2} decimals={1} suffix="%" /></b><span>Success</span><div className="ps-bar"><i style={{ width: '94%' }} /></div></div>
      <div className="ps-stat"><b><CountUp to={89} suffix="%" /></b><span>Directness</span><div className="ps-bar"><i style={{ width: '89%' }} /></div></div>
      <div className="ps-stat"><b><CountUp to={14.2} decimals={1} suffix="s" /></b><span>Avg time</span><div className="ps-bar"><i style={{ width: '38%' }} /></div></div>
    </div>
    <div className="ps-term" style={{ paddingTop: 4 }}>
      <b>/account</b> → <b>/invoices</b><br />
      <span className="ok">89% of people</span> took this path
    </div>
    <div className="ps-floatcard"><strong>Where wrong turns lead</strong>11% opened /settings first.</div>
  </div>
);

export const ShipArt = () => (
  <div className="ps-panel">
    <div className="ps-panel-title"><span>Consensus verified</span><span className="ps-chip">Ready to ship</span></div>
    <div className="ps-term">
      <span className="ps-line" style={{ '--i': 0 }}><b>$ pagesort export --format=nextjs</b></span>
      <span className="ps-line" style={{ '--i': 1 }}>&gt; Compiling 142 routes...</span>
      <span className="ps-line" style={{ '--i': 2 }}><span className="ok">&gt; Written to /app/routes/ (2.4s)</span><i className="ps-caret" /></span>
    </div>
    <div className="ps-floatcard"><strong>Also exports</strong>XML sitemap · Figma tokens · CSV</div>
  </div>
);
