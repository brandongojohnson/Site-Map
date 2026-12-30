import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ref, get, set as dbSet } from 'firebase/database';
import { db } from '../config/firebase';
import { WAVE_DEFAULTS } from './WaveBackground';

// Settings for the hero backdrop: show/hide, style (beams or waves), each style's own
// options, speed, and the colour gradient (low / mid / high stops).
//
// Persistence: the admin's choices are saved site-wide in the Firebase Realtime Database
// (SITE_PATH), so every visitor and device gets the same backdrop. localStorage is only a
// cache so the first paint matches the last known settings instead of flashing the defaults.
// Only the admin account writes (the database rule must enforce that too, see below).
//
//   "siteSettings": { "heroBackground": {
//     ".read": true,
//     ".write": "auth != null && auth.token.email == '<admin email>'" } }
const KEY = 'sortly-wave-settings';
const SITE_PATH = 'siteSettings/heroBackground';
const SAVE_DELAY_MS = 700; // sliders fire constantly while dragging; write once they settle

const valid = (v) => v && typeof v === 'object' && Array.isArray(v.colors) && v.colors.length === 3;

const readCache = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (valid(saved)) {
      const merged = { ...WAVE_DEFAULTS, ...saved };
      // settings saved before the current default style existed move onto it once
      if (saved.rev !== WAVE_DEFAULTS.rev) Object.assign(merged, { style: WAVE_DEFAULTS.style, rev: WAVE_DEFAULTS.rev });
      return merged;
    }
  } catch { /* ignore a corrupt or unavailable store */ }
  return WAVE_DEFAULTS;
};

// returns [settings, update, saveState]; saveState: 'idle' | 'saving' | 'saved' | 'error'
export const useWaveSettings = (isAdmin = false) => {
  const [settings, setSettings] = useState(readCache);
  const [saveState, setSaveState] = useState('idle');
  const edited = useRef(false); // the admin changed something in this session

  // everyone: fetch the site-wide settings once and adopt them
  useEffect(() => {
    let alive = true;
    get(ref(db, SITE_PATH)).then((snap) => {
      const remote = snap.val();
      // an edit made while the fetch was in flight wins; otherwise the saved site settings do
      if (alive && valid(remote) && !edited.current) setSettings({ ...WAVE_DEFAULTS, ...remote });
    }).catch(() => { /* offline or rules not set up: keep the cached / default look */ });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage unavailable */ }
  }, [settings]);

  // admin only: write changes to the database after they settle
  useEffect(() => {
    if (!isAdmin || !edited.current) return undefined;
    setSaveState('saving');
    const timer = setTimeout(() => {
      // JSON round trip drops any undefined values, which the database refuses
      dbSet(ref(db, SITE_PATH), JSON.parse(JSON.stringify(settings)))
        .then(() => setSaveState('saved'))
        .catch((err) => { console.warn('Could not save the hero background site-wide:', err); setSaveState('error'); });
    }, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [settings, isAdmin]);

  const update = useCallback((next) => { edited.current = true; setSettings(next); }, []);
  return [settings, update, saveState];
};

// `for`: which style a slider belongs to (none = both); `when`: extra condition, e.g. only for the pair layout
const SLIDERS = [
  { key: 'amplitude', label: 'Amplitude', min: 0.5, max: 5, step: 0.1, for: 'waves' },
  { key: 'frequency', label: 'Frequency', min: 0.1, max: 2, step: 0.05, digits: 2, for: 'waves' },
  { key: 'horizon', label: 'Horizon', min: 0, max: 1, step: 0.01, digits: 2, for: 'waves' },
  { key: 'beamIntensity', label: 'Intensity', min: 0.3, max: 4, step: 0.1, for: 'beams' },
  { key: 'beamHeight', label: 'Height', min: 0, max: 1, step: 0.01, digits: 2, for: 'beams' },
  { key: 'beamSpread', label: 'Spread', min: 0.05, max: 0.48, step: 0.01, digits: 2, for: 'beams', when: (st) => (st.beamLayout ?? 'pair') === 'pair' },
  { key: 'beamWidth', label: 'Column width', min: 0.03, max: 0.35, step: 0.01, digits: 2, for: 'beams', when: (st) => st.beamLayout !== 'wall' },
  { key: 'beamDensity', label: 'Streak spacing (px)', min: 3, max: 40, step: 1, digits: 0, for: 'beams' },
  { key: 'beamSharpness', label: 'Streak contrast', min: 0.5, max: 5, step: 0.1, for: 'beams' },
  { key: 'beamSway', label: 'Sway', min: 0, max: 0.12, step: 0.005, digits: 3, for: 'beams' },
  { key: 'beamFloor', label: 'Floor glow', min: 0, max: 1, step: 0.01, digits: 2, for: 'beams' },
  { key: 'beamCore', label: 'Hot core', min: 0, max: 1.5, step: 0.05, digits: 2, for: 'beams' },
  { key: 'ribWidth', label: 'Rib width (px)', min: 8, max: 200, step: 1, digits: 0, for: 'ribs' },
  { key: 'ribHeight', label: 'Wave height', min: 0.25, max: 1, step: 0.01, digits: 2, for: 'ribs' },
  { key: 'ribSpeed', label: 'Speed', min: 0, max: 3, step: 0.1, for: 'ribs' },
  { key: 'ribBrightness', label: 'Brightness', min: 0.2, max: 1.6, step: 0.05, digits: 2, for: 'ribs' },
  { key: 'ribDepth', label: 'Rib depth', min: 0, max: 1.3, step: 0.05, digits: 2, for: 'ribs' },
  { key: 'ribRefraction', label: 'Refraction', min: 0, max: 1, step: 0.05, digits: 2, for: 'ribs' },
  { key: 'ribGrain', label: 'Grain', min: 0, max: 3, step: 0.1, for: 'ribs' },
  { key: 'colWidth', label: 'Beam width (px)', min: 60, max: 320, step: 5, digits: 0, for: 'columns' },
  { key: 'colBrightness', label: 'Brightness', min: 0.2, max: 1.6, step: 0.05, digits: 2, for: 'columns' },
  { key: 'colEdges', label: 'Edge contrast', min: 0, max: 3, step: 0.1, for: 'columns' },
  { key: 'colRefraction', label: 'Refraction', min: 0, max: 1, step: 0.05, digits: 2, for: 'columns' },
  { key: 'colGrain', label: 'Grain', min: 0, max: 3, step: 0.1, for: 'columns' },
  { key: 'speed', label: 'Speed', min: 0, max: 3, step: 0.1, when: (st) => ['columns', 'beams', 'waves'].includes(st.style) },
];
const CORNERS = ['Top left', 'Top right', 'Bottom', 'Corner'];
const RIB_STOPS = ['Deep', 'Main', 'Accent', 'Glow'];
const STYLES = [['ribs', 'Wave'], ['columns', 'Columns'], ['ascii', 'ASCII'], ['prism', 'Prism'], ['galaxy', 'Galaxy'], ['beams', 'Curtain'], ['waves', '3D']];
// colour presets for the two UXFirm beam styles; the swatch shows the middle two colours
const PRESETS = {
  ribs: {
    Lagoon: ['#0c3550', '#1fc4dc', '#1c8f7e', '#4fe3f2'],
    Violet: ['#241a5c', '#7b6cf0', '#b354c9', '#b9aaff'],
    Ember: ['#4a1420', '#f0703c', '#c2365c', '#ffc36b'],
    Mono: ['#26282a', '#9a9d9f', '#5d6163', '#e4e6e7'],
  },
  columns: {
    Aurora: ['#1f5e69', '#5ecca8', '#9e99e3', '#a18059'],
    Ocean: ['#123a7a', '#3aa0ff', '#2fd4d4', '#5a62d6'],
    Ember: ['#6b1f2a', '#ff8a4c', '#d9486e', '#e0b04a'],
    Mono: ['#4a4a4a', '#c9c9c9', '#8c8c8c', '#6a6a6a'],
  },
};
const LAYOUTS = [['pair', 'Pair'], ['center', 'Center'], ['wall', 'Wall']];
const STOPS = ['Low', 'Mid', 'High'];

const SAVE_LABEL = { saving: 'Saving…', saved: 'Saved for all visitors', error: 'Not saved: check the database rules' };

const WaveControls = ({ settings, onChange, saveState = 'idle' }) => {
  const [open, setOpen] = useState(false);
  const set = (patch) => onChange({ ...settings, ...patch });
  const setColor = (i, value) => set({ colors: settings.colors.map((c, k) => (k === i ? value : c)) });
  const gradient = `linear-gradient(90deg, ${settings.colors.join(', ')})`;

  return (
    <div className="wave-controls">
      {open && (
        <div className="wave-controls-panel" role="group" aria-label="Wave settings">
          <div className="wave-controls-row">
            <span className="wave-controls-label">Background</span>
            <div className="wave-controls-seg">
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  aria-pressed={(settings.visible !== false) === v}
                  className={(settings.visible !== false) === v ? 'is-on' : ''}
                  onClick={() => set({ visible: v })}
                >
                  {v ? 'Show' : 'Hide'}
                </button>
              ))}
            </div>
          </div>

          <div className="wave-controls-row">
            <span className="wave-controls-label">Style</span>
            <div className="wave-controls-seg wave-controls-styles">
              {STYLES.map(([s, name]) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={settings.style === s}
                  className={settings.style === s ? 'is-on' : ''}
                  onClick={() => set({ style: s })}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          {settings.style === 'waves' && (
          <div className="wave-controls-row">
            <span className="wave-controls-label">Render</span>
            <div className="wave-controls-seg">
              {['surface', 'points'].map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={settings.mode === m}
                  className={settings.mode === m ? 'is-on' : ''}
                  onClick={() => set({ mode: m })}
                >
                  {m === 'surface' ? 'Surface' : 'Points'}
                </button>
              ))}
            </div>
          </div>
          )}

          {settings.style === 'beams' && (
          <div className="wave-controls-row">
            <span className="wave-controls-label">Layout</span>
            <div className="wave-controls-seg">
              {LAYOUTS.map(([v, name]) => {
                const on = (settings.beamLayout ?? WAVE_DEFAULTS.beamLayout) === v;
                return (
                  <button key={v} type="button" aria-pressed={on} className={on ? 'is-on' : ''} onClick={() => set({ beamLayout: v })}>
                    {name}
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {SLIDERS.filter((s) => (!s.for || s.for === settings.style) && (!s.when || s.when(settings))).map(({ key, label, min, max, step, digits = 1 }) => (
            <label key={key} className="wave-controls-row is-stacked">
              <span className="wave-controls-label">
                {label} <b>{Number(settings[key] ?? WAVE_DEFAULTS[key]).toFixed(digits)}</b>
              </span>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={settings[key] ?? WAVE_DEFAULTS[key]}
                onChange={(e) => set({ [key]: parseFloat(e.target.value) })}
              />
            </label>
          ))}

          {(settings.style === 'columns' || settings.style === 'ribs') && (
          <div className="wave-controls-row is-stacked">
            <span className="wave-controls-label">Colors</span>
            <div className="wave-controls-seg wave-controls-styles">
              {Object.entries(PRESETS[settings.style]).map(([name, colors]) => {
                const key = settings.style === 'ribs' ? 'ribColors' : 'colColors';
                const on = colors.join() === (settings[key] ?? WAVE_DEFAULTS[key]).join();
                return (
                  <button key={name} type="button" aria-pressed={on} className={on ? 'is-on' : ''} onClick={() => set({ [key]: colors })}>
                    <i style={{ background: `linear-gradient(135deg, ${colors[1]}, ${colors[2]})` }} />
                    {name}
                  </button>
                );
              })}
            </div>
            <div className="wave-controls-stops">
              {(settings.style === 'ribs' ? RIB_STOPS : CORNERS).map((name, i) => {
                const key = settings.style === 'ribs' ? 'ribColors' : 'colColors';
                const colors = settings[key] ?? WAVE_DEFAULTS[key];
                return (
                  <label key={name} className="wave-controls-stop">
                    <input type="color" value={colors[i]} onChange={(e) => set({ [key]: colors.map((c, k) => (k === i ? e.target.value : c)) })} aria-label={`${name} colour`} />
                    <span>{name}</span>
                  </label>
                );
              })}
            </div>
          </div>
          )}

          {(settings.style === 'beams' || settings.style === 'waves') && (
          <div className="wave-controls-row is-stacked">
            <span className="wave-controls-label">Gradient</span>
            <div className="wave-controls-gradient" style={{ background: gradient }} />
            <div className="wave-controls-stops">
              {STOPS.map((name, i) => (
                <label key={name} className="wave-controls-stop">
                  <input type="color" value={settings.colors[i]} onChange={(e) => setColor(i, e.target.value)} aria-label={`${name} colour`} />
                  <span>{name}</span>
                </label>
              ))}
            </div>
          </div>

          )}

          <button type="button" className="wave-controls-reset" onClick={() => onChange(WAVE_DEFAULTS)}>
            Reset
          </button>
          {SAVE_LABEL[saveState] && (
            <p className={`wave-controls-status${saveState === 'error' ? ' is-error' : ''}`} role="status">{SAVE_LABEL[saveState]}</p>
          )}
        </div>
      )}

      <button
        type="button"
        className="wave-controls-toggle"
        aria-expanded={open}
        aria-label="Wave settings"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="material-symbols-outlined">{open ? 'close' : 'tune'}</span>
      </button>
    </div>
  );
};

export default WaveControls;
