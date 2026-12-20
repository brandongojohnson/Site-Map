import React from 'react';
import './SortlyLogo.css';

// The mark, from /logo.svg (cropped to the shape, drawn in the surrounding text color).
const MARK_PATH =
  'm10.547 34.633v34.199l36.453 21.043v-34.199l-19.484-11.246c-0.16406-0.078126-0.32422-0.16797-0.46875-0.27344l-16.5-9.5273zm63.68 21.938 15.223 8.7891v-34.191l-36.453-21.043v17.609l19.48 11.246c1.0312 0.47656 1.7461 1.5156 1.7461 2.7266v14.867zm-25.484-24.398c-0.16797-0.078125-0.32422-0.16797-0.47266-0.27344l-16.496-9.5234v17.609l19.477 11.246c1.0312 0.47656 1.7461 1.5156 1.7461 2.7266v14.863l15.227 8.7891v-34.191l-19.484-11.25zm-1.7422-7.9062v-19.328h0.011719c0-0.50391 0.12891-1.0195 0.39844-1.4883 0.82031-1.4297 2.6484-1.9219 4.0781-1.1016l42.215 24.371c1.0312 0.47266 1.7461 1.5156 1.7461 2.7266v41.098c-0.007813 0.51172-0.13672 1.0273-0.41016 1.5-0.82812 1.4297-2.6602 1.918-4.0898 1.0898l-16.723-9.6562v19.32c-0.007812 0.51172-0.13672 1.0273-0.41016 1.5-0.82812 1.4297-2.6602 1.918-4.0898 1.0898l-16.727-9.6562v19.32h-0.011719c0 0.50391-0.12891 1.0195-0.39844 1.4883-0.82031 1.4297-2.6484 1.9219-4.0781 1.1016l-42.215-24.371c-1.0312-0.47266-1.7461-1.5156-1.7461-2.7266v-41.098h0.011719c0-0.50391 0.12891-1.0195 0.39844-1.4883 0.82031-1.4297 2.6484-1.9219 4.0781-1.1016l16.738 9.6641v-19.328h0.011718c0-0.50391 0.12891-1.0195 0.39844-1.4883 0.82031-1.4297 2.6484-1.9219 4.0781-1.1016l16.738 9.6641z';

// The PageSort logo: the cube mark next to the wordmark, with an optional context label after
// a divider. className/textClassName let each call site layer on its own color (the mark gets
// the same color class as the wordmark); the mark and type themselves are fixed here so they
// match everywhere.
const SortlyLogo = ({ context, subtitle, className = '', textClassName = '' }) => (
  <div className={`sortly-logo ${className}`}>
    <svg className={`sortly-logo-mark ${textClassName}`} viewBox="4.55 1.95 90.9 96.09" fill="currentColor" aria-hidden="true" focusable="false">
      <path d={MARK_PATH} />
    </svg>
    <span className={`sortly-logo-text ${textClassName}`}>PageSort</span>
    {(context || subtitle) && (
      <>
        <span className="sortly-logo-divider" />
        <div className="sortly-logo-meta">
          {context && <span className="sortly-logo-context">{context}</span>}
          {subtitle && <span className="sortly-logo-subtitle">{subtitle}</span>}
        </div>
      </>
    )}
  </div>
);

export default SortlyLogo;
