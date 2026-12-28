import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ref, push } from 'firebase/database';
import { db } from '../config/firebase';
import { useAuth, signOutUser } from '../card-sort/useAuth';
import WaveBackground from './WaveBackground';
import BeamsBackground from './BeamsBackground';
import ColumnsBackground from './ColumnsBackground';
import ExtraBackground, { EXTRA_STYLES } from './ExtraBackground';
import WaveControls, { useWaveSettings } from './WaveControls';
import SiteNav from './SiteNav';
import SiteStartMenu, { TOOLS } from './SiteStartMenu';
import { HeroIllustration, MapArt, SortArt, TestArt, ShipArt } from './SiteIllustrations';
import SortlyLogo from '../shared/components/SortlyLogo';
import { NextjsMark, FigmaMark } from './BrandLogos';
import { sendContactEmail } from './contactMail';
// The wave rules and the admin settings panel still live in StrataLanding.css (scoped to .strata-lp);
// Site.css is the page itself and is imported last so it wins any tie.
import './StrataUtilities.css';
import './StrataLanding.css';
import './Site.css';

// The PageSort marketing page. One file, top to bottom in page order, composed at the bottom by
// LandingPage. Styles are Site.css (everything under .ps). The line-art mockups are SiteIllustrations,
// the header is SiteNav. Login and sign-up are the modal in src/auth/AuthPage.jsx.

const THEME_KEY = 'sortly-landing-theme'; // shared with the app, which reads 'dark' / 'light'
const ANN_KEY = 'pagesort-announcement-closed';
const PROMO_KEY = 'pagesort-promo-closed';

// Only this account sees the background settings panel.
const WAVE_ADMIN_EMAIL = 'brandon.johnson0416@gmail.com';

const Icon = ({ name }) => <span className="material-symbols-outlined" aria-hidden="true" data-icon={name}>{name}</span>;

const readFlag = (key) => { try { return sessionStorage.getItem(key) === '1'; } catch { return false; } };
const writeFlag = (key) => { try { sessionStorage.setItem(key, '1'); } catch { /* storage unavailable */ } };

// ----------------------------------------------------------------------
// Announcement bar
// ----------------------------------------------------------------------
const Announcement = ({ onClose }) => (
  <div className="ps-ann" role="region" aria-label="Announcement">
    <span className="ps-ann-lead"><i className="ps-dot" /><span className="ps-ann-full">Your first sitemap, card sort and tree test are free</span><span className="ps-ann-short">First sitemap, card sort &amp; tree test free</span></span>
    <span className="ps-ann-sep" aria-hidden="true" />
    <a href="#pricing">See pricing <Icon name="arrow_forward" /></a>
    <button type="button" className="ps-ann-close" onClick={onClose} aria-label="Dismiss announcement"><Icon name="close" /></button>
  </div>
);

// ----------------------------------------------------------------------
// Hero
// ----------------------------------------------------------------------
// The animated backdrop is off by default (the page is plain white, like the reference site). It only
// appears when the settings panel turns it on, and then the hero text switches to light-on-dark.
function Hero({ onStart, user, wave }) {
  const showBg = wave.visible === true;
  const bg = !showBg ? null
    : wave.style === 'waves' ? <WaveBackground light={false} settings={wave} />
      : wave.style === 'beams' ? <BeamsBackground light={false} settings={wave} />
        : (wave.style === 'ribs' || wave.style === 'columns') ? <ColumnsBackground light={false} settings={wave} />
          : EXTRA_STYLES.includes(wave.style) ? <ExtraBackground light={false} style={wave.style} /> : null;

  return (
    <section id="product" className={`ps-hero${bg ? ' ps-hero--bg' : ''}`}>
      {bg && <div className="ps-bgwrap strata-lp" aria-hidden="true">{bg}</div>}
      <div className="ps-hero-grid">
        <div className="ps-hero-copy">
          <span className="ps-pill"><i className="ps-dot" />Sitemaps, card sorting &amp; tree testing</span>
          <h1 className="ps-h1"><span>Turn complexity</span> <span>into clarity.</span></h1>
          <p className="ps-lead">
            Plan site structure, sort content and test navigation in one shared workspace.
          </p>
          <div className="ps-hero-cta">
            <SiteStartMenu label={user ? 'Get started' : 'Start for free'} onSelect={onStart} />
            <a className="ps-btn ps-btn--outline" href="#contact">Book a demo</a>
          </div>
          <p className="ps-hero-note">No credit card. One free session on each tool.</p>
        </div>
        <HeroIllustration />
      </div>
    </section>
  );
}

// ----------------------------------------------------------------------
// "Exports to" wall (the slot autosana uses for customer logos)
// ----------------------------------------------------------------------
// Real brand marks for the tools we export to; the file formats keep a plain glyph (they have no logo).
const EXPORTS = [
  [<NextjsMark />, 'Next.js'],
  [<FigmaMark />, 'Figma'],
  [<Icon name="code" />, 'XML sitemap'],
  [<Icon name="image" />, 'PNG & PDF'],
];

const Exports = () => (
  <div className="ps-sec">
    <p className="ps-body ps-wall-label">Plan it here, then export it to wherever your team builds.</p>
    {/* four identical sets scroll left; the three copies are hidden from screen readers */}
    <div className="ps-marquee">
      <div className="ps-marquee-track">
        {[0, 1, 2, 3].map((copy) => (
          <div key={copy} className="ps-marquee-set" aria-hidden={copy > 0 ? 'true' : undefined}>
            {EXPORTS.map(([mark, label]) => <div key={label} className="ps-wall-cell">{mark}{label}</div>)}
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ----------------------------------------------------------------------
// How it works: four steps
// ----------------------------------------------------------------------
const STEPS = [
  {
    chip: 'Map', Art: MapArt,
    title: 'Plan structure on an infinite canvas.',
    body: 'Drag, nest and rebalance pages visually. The canvas keeps large sitemaps consistent as they grow.',
    list: ['Automatic sub-tree rebalancing', 'Zero-orphan governance', 'Real-time collaboration'],
  },
  {
    chip: 'Sort', Art: SortArt,
    title: 'Learn how people group your content.',
    body: 'Gather mental models with open, closed or hybrid card sorts, and watch the consensus build up live.',
    list: ['Open, closed and hybrid sorts', 'Participants need no account', 'Turn results into a sitemap'],
  },
  {
    chip: 'Test', Art: TestArt,
    title: 'Stress-test navigation before you build.',
    body: 'Tree tests show whether people can find things in your proposed structure: success, directness and the path they took.',
    list: ['Success and directness rates', 'Path analysis for every task', 'Share one link with participants'],
  },
  {
    chip: 'Ship', Art: ShipArt,
    title: 'Hand developers a structure, not a screenshot.',
    body: 'Export the agreed architecture straight to code, with every route and redirect accounted for.',
    list: ['XML sitemaps and Next.js scaffolds', 'Figma token maps', 'PNG and PDF for stakeholders'],
  },
];

const HowItWorks = () => (
  <section id="how" className="ps-sec">
    <div className="ps-pad">
      <div className="ps-head">
        <h2 className="ps-h2">
          One workspace for your whole architecture. <span className="ps-dim">Map it, sort it, test it, ship it.</span>
        </h2>
      </div>
    </div>
    {STEPS.map(({ chip, Art, title, body, list }) => (
      <div key={chip} className="ps-step">
        <div className="ps-step-art ps-ill-dots">
          <span className="ps-chip">{chip}</span>
          <Art />
        </div>
        <div className="ps-step-copy">
          <h3 className="ps-h3">{title}</h3>
          <p className="ps-body">{body}</p>
          <ul className="ps-step-list">
            {list.map((item) => <li key={item}><span className="ps-check ps-check--green"><Icon name="check" /></span>{item}</li>)}
          </ul>
        </div>
      </div>
    ))}
  </section>
);

// ----------------------------------------------------------------------
// Capabilities
// ----------------------------------------------------------------------
const CAPABILITIES = [
  ['view_column', 'Card Sorting', 'Discover mental models by having users group topics into spatial clusters, with a live similarity matrix.'],
  ['alt_route', 'Tree Testing', 'Validate a proposed hierarchy with zero graphic noise. Measure directness and task completion instantly.'],
  ['hub', 'Algorithmic Synthesis', 'Convert research dendrograms directly into production-ready sitemap structures without manual drafting.'],
  ['groups', 'Real-Time Collaboration', 'Work simultaneously across design, product and engineering, with spatial presence and node comments.'],
  ['fork_right', 'Branching & Version History', 'Stage complex site migrations on isolated branches without disrupting your canonical sitemap.'],
  ['data_object', 'Developer Handoff', 'Instant compilation into XML sitemaps, Next.js App Router scaffolds and Figma token maps.'],
];

const Capabilities = () => (
  <section id="features" className="ps-sec">
    <div className="ps-pad">
      <div className="ps-head">
        <span className="ps-tag">Features</span>
        <h2 className="ps-h2">Everything information architecture needs. <span className="ps-dim">Nothing it doesn't.</span></h2>
      </div>
    </div>
    <div className="ps-grid ps-grid--3">
      {CAPABILITIES.map(([icon, title, body]) => (
        <div key={title} className="ps-cell">
          <span className="ps-cell-icon"><Icon name={icon} /></span>
          <h3 className="ps-cell-title">{title}</h3>
          <p className="ps-body">{body}</p>
        </div>
      ))}
    </div>
  </section>
);

// ----------------------------------------------------------------------
// Use cases
// ----------------------------------------------------------------------
const USE_CASES = [
  ['SaaS', 'SaaS Multi-Product Platform', '140+ nodes', ['/workspace/[id]/settings', '/members · RBAC matrix', '/audit-logs · SOC2 retention']],
  ['E-commerce', 'Global E-commerce Megamenu', 'Faceted search', ['/shop/apparel/outerwear', '/unisex · Dynamic filter', '/waterproof · Canonical tag']],
  ['Developer hub', 'Developer Documentation Hub', 'Docs as code', ['/docs/api/v2/auth', 'POST /oauth/token · 200 OK', 'GET /userinfo · Scoped']],
  ['Enterprise', 'Enterprise Knowledge Architecture', 'Security', ['/internal/security/policies', '/incident-response-v4', '/soc2-type-2-procedures']],
];

const UseCases = () => (
  <section id="use-cases" className="ps-sec">
    <div className="ps-pad">
      <div className="ps-head">
        <span className="ps-tag">Use cases</span>
        <h2 className="ps-h2">Built for structure <span className="ps-dim">at any scale.</span></h2>
      </div>
    </div>
    <div className="ps-grid ps-grid--2">
      {USE_CASES.map(([tag, title, meta, paths]) => (
        <div key={title} className="ps-cell">
          <span className="ps-tag">{tag} · {meta}</span>
          <h3 className="ps-cell-title">{title}</h3>
          <ul className="ps-paths">{paths.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      ))}
    </div>
  </section>
);

// ----------------------------------------------------------------------
// Pricing
// ----------------------------------------------------------------------
const Plan = ({ name, price, unit, features, cta, children }) => (
  <div className="ps-plan">
    <div className="ps-plan-name">{name}{children}</div>
    <div className="ps-price"><b key={price} className="ps-swap">{price}</b><span>{unit}</span></div>
    <ul className="ps-feat">{features.map((f) => <li key={f}><Icon name="check" />{f}</li>)}</ul>
    {cta}
  </div>
);

const Pricing = ({ onSelectPlan }) => {
  const [yearly, setYearly] = useState(false);
  return (
    <section id="pricing" className="ps-sec">
      <div className="ps-pad">
        <div className="ps-head ps-head--row">
          <div className="ps-head">
            <span className="ps-tag">Pricing</span>
            <h2 className="ps-h2">Structure your site. <span className="ps-dim">Scale with confidence.</span></h2>
          </div>
          <div className="ps-seg" role="group" aria-label="Billing period">
            <button type="button" className={yearly ? '' : 'is-on'} onClick={() => setYearly(false)}>Monthly</button>
            <button type="button" className={yearly ? 'is-on' : ''} onClick={() => setYearly(true)}>Annual<small>Save 20%</small></button>
          </div>
        </div>
      </div>
      <div className="ps-plans">
        <Plan
          name="Starter" price="$0" unit="to try"
          features={['1 Free Sitemap Session', 'Up to 50 Visual Nodes', '1 Free Card Sort Session (30 participants)', '1 Free Tree Test Session (30 participants)']}
          cta={<a className="ps-btn ps-btn--outline ps-btn--block" href="/signup" onClick={onSelectPlan}>Start for free</a>}
        />
        <Plan
          name="Professional" price={yearly ? '$39' : '$49'} unit="/ seat / month"
          features={['Unlimited Sitemaps & Nodes', 'Unlimited Card Sorts & Tree Tests', 'Multiplayer Spatial Canvas', 'Git-style Branching & Diffs']}
          cta={<a className="ps-btn ps-btn--primary ps-btn--block" href="/signup" onClick={onSelectPlan}>Upgrade to Pro</a>}
        ><span className="ps-chip">Popular</span></Plan>
        <Plan
          name="Enterprise" price="Custom" unit="/ annual"
          features={['SAML / Okta SSO', 'Custom Research Panel Recruiting', 'SOC2 Type II & HIPAA']}
          cta={<a className="ps-btn ps-btn--outline ps-btn--block" href="#contact">Contact Enterprise Sales</a>}
        />
      </div>
    </section>
  );
};

// ----------------------------------------------------------------------
// FAQ
// ----------------------------------------------------------------------
const QUESTIONS = [
  {
    q: 'How long does a card sort take to set up?',
    a: 'Most studies take a few minutes. Add your cards, choose open, closed or hybrid, and send the link. No spreadsheet templates or manual tallying required.',
  },
  {
    q: 'Do participants need an account to join?',
    a: "No. Anyone with the study link can join and sort. An account is only required for the study's owner.",
  },
  {
    q: 'What is the difference between open, closed and hybrid sorts?',
    a: 'Open sorts let participants create their own categories, closed sorts use categories you define, and hybrid sorts let them do both: start from your categories but add new ones as needed.',
  },
  {
    q: 'Can I export my sitemap?',
    a: 'Yes. Sitemaps built from your results export to PNG and PDF, and Professional plans add Figma and CSV export.',
  },
  {
    q: 'Do I need a credit card to start?',
    a: 'No. The Starter plan is free and needs no payment details. Upgrade only when you need more.',
  },
];

const FaqItem = ({ q, a, id, open, onToggle }) => {
  const panel = `faq-panel-${id}`;
  return (
    <div className={`ps-q${open ? ' is-open' : ''}`}>
      <button type="button" aria-expanded={open} aria-controls={panel} onClick={onToggle}>
        {q}<Icon name="add" />
      </button>
      <div className="ps-q-a" id={panel} role="region"><div><p>{a}</p></div></div>
    </div>
  );
};

const Faq = () => {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="ps-sec">
      <div className="ps-faq">
        <div className="ps-faq-title">
          <h2 className="ps-h2">Questions</h2>
          <p className="ps-body">Can't find your answer? <a className="ps-link" href="#contact">Send us a note</a>.</p>
        </div>
        <div className="ps-faq-list">
          {QUESTIONS.map((item, i) => (
            <FaqItem key={item.q} {...item} id={i} open={open === i} onToggle={() => setOpen(open === i ? -1 : i)} />
          ))}
        </div>
      </div>
    </section>
  );
};

// ----------------------------------------------------------------------
// Contact
// ----------------------------------------------------------------------
const ContactForm = () => {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [honey, setHoney] = useState(''); // hidden field: only bots fill it in
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error

  const onChange = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return;
    if (honey) { setStatus('sent'); return; } // a bot: look like it worked, send nothing
    setStatus('sending');
    const record = { name: form.name.trim(), email: form.email.trim(), message: form.message.trim() };
    const [mailed, saved] = await Promise.allSettled([
      sendContactEmail(record),
      push(ref(db, 'contactMessages'), { ...record, submittedAt: Date.now() }),
    ]);
    if (mailed.status === 'rejected') console.error('Contact email failed:', mailed.reason);
    if (saved.status === 'rejected') console.error('Contact message was not saved:', saved.reason);
    if (mailed.status === 'rejected' && saved.status === 'rejected') {
      setStatus('error');
      return;
    }
    setStatus('sent');
    setForm({ name: '', email: '', message: '' });
  };

  if (status === 'sent') {
    return (
      <div className="ps-contact-form">
        <div className="ps-sent" role="status">
          <Icon name="check_circle" />
          <h3 className="ps-cell-title">Message sent</h3>
          <p className="ps-body">We'll get back to you shortly.</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="ps-contact-form">
      <div className="ps-form-row">
        <input className="ps-field" type="text" required placeholder="Name" aria-label="Name" value={form.name} onChange={onChange('name')} />
        <input className="ps-field" type="email" required placeholder="Email" aria-label="Email" value={form.email} onChange={onChange('email')} />
      </div>
      <input
        type="text"
        name="_honey"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={honey}
        onChange={(e) => setHoney(e.target.value)}
        style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
      />
      <textarea className="ps-field" required rows={5} placeholder="How can we help?" aria-label="Message" value={form.message} onChange={onChange('message')} />
      {status === 'error' && <p className="ps-form-err" role="alert">Something went wrong sending your message. Please try again.</p>}
      <button type="submit" className="ps-btn ps-btn--primary ps-btn--block" disabled={status === 'sending'}>
        {status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
};

const Contact = () => (
  <section id="contact" className="ps-sec">
    <div className="ps-contact">
      <div className="ps-contact-copy">
        <span className="ps-tag">Get in touch</span>
        <h2 className="ps-h2">Have a question <span className="ps-dim">before you start?</span></h2>
        <p className="ps-body" style={{ maxWidth: 400 }}>
          Whether you're comparing tools or already mid-study, send us a note. We read every message and usually reply within a day.
        </p>
      </div>
      <ContactForm />
    </div>
  </section>
);

// ----------------------------------------------------------------------
// Closing call to action and footer
// ----------------------------------------------------------------------
const FinalCta = ({ onStart, user }) => (
  <section className="ps-sec">
    <div className="ps-cta-head">
      <h2 className="ps-h2">Ship structure, <span className="ps-dim">not guesses.</span></h2>
    </div>
    <div className="ps-cta-cells">
      <div className="ps-cta-cell">
        <h3 className="ps-cell-title">Start for free</h3>
        <p className="ps-body">One sitemap, one card sort and one tree test, on us. No credit card required.</p>
        <div className="ps-btns"><SiteStartMenu label={user ? 'Get started' : 'Start for free'} onSelect={onStart} /></div>
      </div>
      <div className="ps-cta-cell">
        <h3 className="ps-cell-title">Talk to us</h3>
        <p className="ps-body">Rolling PageSort out to a team? We'll walk you through it and answer your questions.</p>
        <div className="ps-btns"><a className="ps-btn ps-btn--outline" href="#contact">Book a demo</a></div>
      </div>
    </div>
  </section>
);

const Footer = ({ dark, setDark, onStart, onLogin, user }) => (
  <footer className="ps-footer">
    <div className="ps-footer-grid">
      <div className="ps-footer-brand">
        <SortlyLogo />
        <p>Plan site structure, sort content and test navigation in one workspace.</p>
      </div>
      <div className="ps-footer-col">
        <h3>Product</h3>
        <ul>
          {TOOLS.map((t) => (
            <li key={t.target}><a href="/signup" onClick={(e) => { e.preventDefault(); onStart(t.target); }}>{t.title}</a></li>
          ))}
        </ul>
      </div>
      <div className="ps-footer-col">
        <h3>Explore</h3>
        <ul>
          <li><a href="#how">How it works</a></li>
          <li><a href="#features">Features</a></li>
          <li><a href="#use-cases">Use cases</a></li>
          <li><a href="#pricing">Pricing</a></li>
        </ul>
      </div>
      <div className="ps-footer-col">
        <h3>Company</h3>
        <ul>
          <li><a href="#faq">FAQ</a></li>
          <li><a href="#contact">Contact</a></li>
          <li><a href="#contact">Book a demo</a></li>
          {!user && <li><a href="/login" onClick={onLogin}>Log in</a></li>}
        </ul>
      </div>
    </div>
    <div className="ps-footer-base">
      <span>© {new Date().getFullYear()} PageSort. All rights reserved.</span>
      <div className="ps-theme" role="group" aria-label="Theme">
        <button type="button" className={dark ? '' : 'is-on'} onClick={() => setDark(false)} aria-label="Light theme" aria-pressed={!dark}><Icon name="light_mode" /></button>
        <button type="button" className={dark ? 'is-on' : ''} onClick={() => setDark(true)} aria-label="Dark theme" aria-pressed={dark}><Icon name="dark_mode" /></button>
      </div>
    </div>
  </footer>
);

// bottom-left card, dismissible for the visit
const Promo = ({ onStart, onClose }) => (
  <aside className="ps-toast" aria-label="Free to try">
    <div className="ps-toast-main">
      <button type="button" className="ps-toast-x" onClick={onClose} aria-label="Dismiss"><Icon name="close" /></button>
      <div className="ps-toast-title"><Icon name="account_tree" />Free to try</div>
      <p>One sitemap, one card sort and one tree test, on us.</p>
      <button type="button" className="ps-btn ps-btn--primary ps-btn--block" onClick={() => onStart('editor')}>Start for free</button>
    </div>
    <a className="ps-toast-foot" href="#pricing">See pricing <Icon name="arrow_forward" /></a>
  </aside>
);

// ----------------------------------------------------------------------
// Scroll reveal
// ----------------------------------------------------------------------
// Blocks fade and rise into view as they enter the viewport. Chosen by selector so the markup stays
// free of animation attributes; elements entering together are staggered in reading order. The hero
// is left alone so the first view never starts blank.
const REVEAL_TARGETS = [
  '.ps-wall-label', '.ps-marquee',
  '.ps-sec .ps-head', '.ps-step', '.ps-cell', '.ps-plan', '.ps-seg',
  '.ps-faq-title', '.ps-q', '.ps-contact-copy', '.ps-contact-form',
  '.ps-cta-head', '.ps-cta-cell', '.ps-footer-grid',
];

function useScrollReveal(rootRef) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const targets = [...new Set(REVEAL_TARGETS.flatMap((sel) => [...root.querySelectorAll(sel)]))];
    // never animate something inside another animated block (they'd compound)
    const list = targets.filter((el) => !targets.some((o) => o !== el && o.contains(el)));

    // attributes (not classes): React owns className and would otherwise wipe them
    root.setAttribute('data-reveal-ready', '');
    list.forEach((el) => el.setAttribute('data-reveal', ''));

    const io = new IntersectionObserver((entries) => {
      const entering = entries.filter((e) => e.isIntersecting).map((e) => e.target)
        .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      entering.forEach((el, i) => {
        el.style.setProperty('--reveal-delay', `${Math.min(i * 70, 350)}ms`);
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
    list.forEach((el) => io.observe(el));

    return () => {
      io.disconnect();
      root.removeAttribute('data-reveal-ready');
      list.forEach((el) => { el.removeAttribute('data-reveal'); el.classList.remove('is-in'); el.style.removeProperty('--reveal-delay'); });
    };
  }, [rootRef]);
}

// ----------------------------------------------------------------------
// Parallax
// ----------------------------------------------------------------------
// The Map / Sort / Test / Ship rows drift at different speeds as they scroll through the viewport. The
// hook only publishes how far each row's centre is from the viewport centre (--pd, -1..1); the CSS decides
// how far the illustration, its dotted backdrop and the copy move for that value.
function useParallax(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const rows = [...root.querySelectorAll('.ps-step')];
    let raf = 0;

    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      rows.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -120 || r.top > vh + 120) return; // off screen: keep the last value
        const d = (r.top + r.height / 2 - vh / 2) / vh;
        el.style.setProperty('--pd', Math.max(-1, Math.min(1, d)).toFixed(3));
      });
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };

    update();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      if (raf) cancelAnimationFrame(raf);
      rows.forEach((el) => el.style.removeProperty('--pd'));
    };
  }, [rootRef]);
}

// ----------------------------------------------------------------------
// Page: owns the theme and login state and composes the sections
// ----------------------------------------------------------------------
const LandingPage = ({ onGetStarted }) => {
  const [wave, setWave] = useWaveSettings();
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem(THEME_KEY) === 'dark'; } catch { return false; }
  });
  const [annOpen, setAnnOpen] = useState(() => !readFlag(ANN_KEY));
  const [promoOpen, setPromoOpen] = useState(() => !readFlag(PROMO_KEY));
  const { user } = useAuth();
  const rootRef = useRef(null);
  useScrollReveal(rootRef);
  useParallax(rootRef);

  // page-level niceties: smooth anchor scrolling and a matching overscroll colour
  useEffect(() => {
    const html = document.documentElement;
    const prev = { sb: html.style.scrollBehavior, bg: document.body.style.background, ob: document.body.style.overscrollBehavior };
    html.style.scrollBehavior = 'smooth';
    return () => {
      html.style.scrollBehavior = prev.sb;
      document.body.style.background = prev.bg;
      document.body.style.overscrollBehavior = prev.ob;
    };
  }, []);

  useEffect(() => {
    try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch { /* storage unavailable */ }
    document.body.style.background = dark ? '#0a0a0a' : '#ffffff';
  }, [dark]);

  const start = (target) => { if (onGetStarted) onGetStarted(target); };
  const go = (e) => { e.preventDefault(); if (onGetStarted) onGetStarted('studio'); };
  const login = (e) => { e.preventDefault(); if (onGetStarted) onGetStarted(user ? 'studio' : 'login'); };
  const isAdmin = user?.email?.toLowerCase() === WAVE_ADMIN_EMAIL;

  return (
    <div ref={rootRef} id="top" className={`ps${dark ? ' is-dark' : ''}${isAdmin ? ' ps-admin' : ''}`}>
      {annOpen && <Announcement onClose={() => { writeFlag(ANN_KEY); setAnnOpen(false); }} />}
      <SiteNav
        dark={dark}
        onToggleTheme={() => setDark((v) => !v)}
        user={user}
        onLogin={login}
        onSignOut={signOutUser}
        onStart={start}
      />
      <main className="ps-frame">
        <Hero user={user} wave={wave} onStart={start} />
        <Exports />
        <HowItWorks />
        <Capabilities />
        <UseCases />
        <Pricing onSelectPlan={go} />
        <Faq />
        <Contact />
        <div className="ps-hatch" aria-hidden="true" />
        <FinalCta user={user} onStart={start} />
      </main>
      <div className="ps-frame">
        <Footer dark={dark} setDark={setDark} onStart={start} onLogin={login} user={user} />
      </div>
      {promoOpen && <Promo onStart={start} onClose={() => { writeFlag(PROMO_KEY); setPromoOpen(false); }} />}

      {isAdmin && <div className="strata-lp ps-admin"><WaveControls settings={wave} onChange={setWave} /></div>}
    </div>
  );
};

export default LandingPage;
