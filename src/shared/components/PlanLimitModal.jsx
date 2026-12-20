import React, { useEffect, useState } from 'react';
import { onPlanLimit, PRO_PRICE, UPGRADE_HREF, UPGRADE_LABEL } from '../plan';
import './PlanLimitModal.css';

// The paywall, shown whenever a free-plan limit is hit (see shared/plan.js).
const PlanLimitModal = () => {
  const [message, setMessage] = useState(null);
  useEffect(() => onPlanLimit(setMessage), []);
  useEffect(() => {
    if (!message) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMessage(null); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [message]);
  if (!message) return null;
  const close = () => setMessage(null);
  return (
    <div className="plan-limit-overlay" onClick={close} role="presentation">
      <div className="plan-limit-card" role="dialog" aria-modal="true" aria-labelledby="plan-limit-title" onClick={(e) => e.stopPropagation()}>
        <span className="material-symbols-outlined plan-limit-icon">lock</span>
        <h2 className="plan-limit-title" id="plan-limit-title">Upgrade to keep going</h2>
        <p className="plan-limit-text">{message}</p>
        <div className="plan-limit-plan">
          <div className="plan-limit-plan-head">
            <span>Professional</span>
            <span><strong>{PRO_PRICE}</strong> / seat / month</span>
          </div>
          <ul>
            <li>Unlimited sitemaps and pages</li>
            <li>Unlimited card sorts and tree tests</li>
            <li>Unlimited participants</li>
            <li>Sitemap export</li>
          </ul>
        </div>
        <div className="plan-limit-actions">
          <a className="plan-limit-primary" href={UPGRADE_HREF}>{UPGRADE_LABEL}</a>
          <button type="button" className="plan-limit-secondary" onClick={close}>Not now</button>
        </div>
      </div>
    </div>
  );
};

export default PlanLimitModal;
