import { useEffect, useState } from 'react';
import { ref, get, set, remove, runTransaction } from 'firebase/database';
import { db, auth } from '../config/firebase';
import { useAuth } from '../card-sort/useAuth';

// Plans. Everyone is paywalled: a free account gets one session in each service
// (sitemap, card sort, tree test). An account is upgraded by setting
// users/{uid}/plan = 'pro' in the database, or by listing its email in PRO_EMAILS.
//
// NOTE: this is enforced in the client. It keeps honest users inside the free
// plan, but real enforcement needs Firebase security rules (or a backend) that
// check the same things and stop users writing their own `plan` or `usage`.
export const PRO_EMAILS = [];

// Where "Upgrade to Pro" sends people, e.g. a Stripe Payment Link. Set
// VITE_CHECKOUT_URL in .env.local; until then the button goes to the contact form.
export const CHECKOUT_URL = import.meta.env.VITE_CHECKOUT_URL || '';
export const UPGRADE_HREF = CHECKOUT_URL || '/#contact';
export const UPGRADE_LABEL = CHECKOUT_URL ? 'Upgrade to Pro' : 'Contact us to upgrade';
export const PRO_PRICE = '$49';

const UNLIMITED = Infinity;
export const PLAN_LIMITS = {
  free: {
    sitemapNodes: 50, // pages per sitemap
    participants: 30, // responses per study
    export: false, // sitemap JSON export
  },
  pro: {
    sitemapNodes: UNLIMITED,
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

// Thrown when an action would exceed the plan; UIs catch it and
// call handlePlanError(err) to show the paywall.
export class PlanLimitError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PlanLimitError';
  }
}

// ---------- One free session per service ----------
//
// Using the free session is recorded at users/{uid}/usage/{service}, separately
// from the sitemap or study itself, so deleting the work doesn't give it back.

const SERVICES = {
  sitemap: { name: 'sitemap', plural: 'sitemaps' },
  cardSort: { name: 'card sort', plural: 'card sorts' },
  treeTest: { name: 'tree test', plural: 'tree tests' },
};

const usedError = (service) =>
  new PlanLimitError(`You've used your free ${SERVICES[service].name} session. Upgrade to Pro for unlimited ${SERVICES[service].plural}.`);

const usagePath = (uid, service) => `users/${uid}/usage/${service}`;

// Work made before usage was recorded counts as the free session.
const hasEarlierWork = async (service, uid) => {
  if (service === 'sitemap') {
    const snap = await get(ref(db, 'sitemapBoards'));
    return Object.values(snap.val() || {}).some((b) => b.ownerId === uid);
  }
  const index = service === 'cardSort' ? 'studies' : 'treeTestStudies';
  return (await get(ref(db, `users/${uid}/${index}`))).exists();
};

const requireUser = () => {
  const user = auth.currentUser;
  if (!user) throw new PlanLimitError('Create an account to start your free session.');
  return user;
};

// Throws PlanLimitError if the free session is gone. Uses nothing up: call it
// before opening a setup screen, so people hit the paywall before doing work.
export const assertSessionAvailable = async (service) => {
  const user = requireUser();
  if ((await getPlan(user)) === 'pro') return;
  if ((await get(ref(db, usagePath(user.uid, service)))).exists()) throw usedError(service);
  if (await hasEarlierWork(service, user.uid)) {
    set(ref(db, usagePath(user.uid, service)), { at: Date.now() }).catch(() => {});
    throw usedError(service);
  }
};

// Uses up the free session (atomically, so two tabs can't both get it).
// Resolves to an undo function, for when the action it paid for fails.
export const claimSession = async (service) => {
  const user = requireUser();
  if ((await getPlan(user)) === 'pro') return async () => {};
  await assertSessionAvailable(service);
  const usageRef = ref(db, usagePath(user.uid, service));
  const result = await runTransaction(
    usageRef,
    (current) => (current === null ? { at: Date.now() } : undefined),
    { applyLocally: false }
  );
  if (!result.committed) throw usedError(service);
  return () => remove(usageRef).catch(() => {});
};

// ---------- Paywall notice ----------

const EVENT = 'sortly-plan-limit';
export const notifyPlanLimit = (message) => window.dispatchEvent(new CustomEvent(EVENT, { detail: { message } }));
export const onPlanLimit = (fn) => {
  const h = (e) => fn(e.detail.message);
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
};

// Returns true (and shows the paywall) when err is a plan limit; false otherwise.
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
