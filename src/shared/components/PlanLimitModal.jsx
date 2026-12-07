import React, { useEffect, useState } from 'react';
import { onPlanLimit } from '../plan';
import './PlanLimitModal.css';

// Global notice shown when a free-plan limit is hit (see shared/plan.js).
const PlanLimitModal = () => {
  const [message, setMessage] = useState(null);
  useEffect(() => onPlanLimit(setMessage), []);
  if (!message) return null;
  const close = () => setMessage(null);
  return (
    <div className="plan-limit-overlay" onClick={close} role="presentation">
      <div className="plan-limit-card" role="dialog" aria-modal="true" aria-label="Plan limit" onClick={(e) => e.stopPropagation()}>
        <span className="material-symbols-outlined plan-limit-icon">lock</span>
        <h2 className="plan-limit-title">Free plan limit reached</h2>
        <p className="plan-limit-text">{message}</p>
        <div className="plan-limit-actions">
          <a className="plan-limit-primary" href="/#pricing">See plans</a>
          <button type="button" className="plan-limit-secondary" onClick={close}>Close</button>
        </div>
      </div>
    </div>
  );
};

export default PlanLimitModal;
