import React, { useEffect, useState } from 'react';
import { WAVE_DEFAULTS } from './WaveBackground';

// Settings for the hero wave backdrop: show/hide, amplitude, frequency, speed, the colour
// gradient (low / mid / high stops) and surface vs points rendering. Choices are
// remembered in localStorage.
const KEY = 'sortly-wave-settings';

export const useWaveSettings = () => {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && Array.isArray(saved.colors) && saved.colors.length === 3) return { ...WAVE_DEFAULTS, ...saved };
    } catch { /* ignore a corrupt or unavailable store */ }
    return WAVE_DEFAULTS;
  });
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage unavailable */ }
  }, [settings]);
  return [settings, setSettings];
};

const SLIDERS = [
  { key: 'amplitude', label: 'Amplitude', min: 0.5, max: 5, step: 0.1 },
  { key: 'frequency', label: 'Frequency', min: 0.1, max: 2, step: 0.05 },
  { key: 'speed', label: 'Speed', min: 0, max: 3, step: 0.1 },
  { key: 'horizon', label: 'Horizon', min: 0, max: 1, step: 0.01 },
];
const STOPS = ['Low', 'Mid', 'High'];

const WaveControls = ({ settings, onChange }) => {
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

          {SLIDERS.map(({ key, label, min, max, step }) => (
            <label key={key} className="wave-controls-row is-stacked">
              <span className="wave-controls-label">
                {label} <b>{Number(settings[key]).toFixed(key === 'frequency' || key === 'horizon' ? 2 : 1)}</b>
              </span>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={settings[key]}
                onChange={(e) => set({ [key]: parseFloat(e.target.value) })}
              />
            </label>
          ))}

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

          <button type="button" className="wave-controls-reset" onClick={() => onChange(WAVE_DEFAULTS)}>
            Reset
          </button>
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
