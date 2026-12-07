import { useEffect, useState } from 'react';
import { ref, get } from 'firebase/database';
import { db } from '../config/firebase';
import { useAuth } from '../card-sort/useAuth';

// Plans. Everyone who signs in via "Start for free" is on the free plan; an
// account is upgraded by listing it in PRO_EMAILS or by setting
// users/{uid}/plan = 'pro' in the database.
//
// NOTE: these limits are enforced in the client. They keep honest users inside
// the free plan, but a determined user could bypass them — real enforcement
// needs Firebase security rules (or a backend) that check the same limits.
export const PRO_EMAILS = ['brandon.johnson0416@gmail.com'];

const UNLIMITED = Infinity;
export const PLAN_LIMITS = {
  free: {
    sitemapProjects: 1, // active sitemap projects
    sitemapNodes: 50, // pages per sitemap
    cardSorts: 1, // card sort studies
    treeTests: 1, // tree test studies
    participants: 30, // responses per study
    export: false, // sitemap JSON export
  },
  pro: {
    sitemapProjects: UNLIMITED,
    sitemapNodes: UNLIMITED,
    cardSorts: UNLIMITED,
    treeTests: UNLIMITED,
    participants: UNLIMITED,
    export: true,
  },
};

export const limitsFor = (plan) => PLAN_LIMITS[plan] || PLAN_LIMITS.free;

export const getPlan = async (user) => {
  if (!user) return 'free';
  if (PRO_EMAILS.includes((user.email || '').toLowerCase())) return 'pro';
  try {
    const snap = await get(ref(db, `users/${user.uid}/plan`));
    return snap.val() === 'pro' ? 'pro' : 'free';
  } catch {
    return 'free'; // unreadable → treat as free
  }
};

// Thrown by the stores when an action would exceed the plan; UIs catch it and
// call handlePlanError(err) to show the upgrade notice.
export class PlanLimitError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PlanLimitError';
  }
}

const EVENT = 'sortly-plan-limit';
export const notifyPlanLimit = (message) => window.dispatchEvent(new CustomEvent(EVENT, { detail: { message } }));
export const onPlanLimit = (fn) => {
  const h = (e) => fn(e.detail.message);
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
};

// Returns true (and shows the notice) when err is a plan limit; false otherwise.
export const handlePlanError = (err) => {
  if (err instanceof PlanLimitError) {
    notifyPlanLimit(err.message);
    return true;
  }
  return false;
};

// { plan, limits, isFree } for the signed-in user (free until resolved).
export const usePlan = () => {
  const { user } = useAuth();
  const [plan, setPlan] = useState('free');
  useEffect(() => {
    let live = true;
    getPlan(user).then((p) => live && setPlan(p));
    return () => { live = false; };
  }, [user]);
  const limits = limitsFor(plan);
  return { plan, limits, isFree: plan === 'free' };
};
