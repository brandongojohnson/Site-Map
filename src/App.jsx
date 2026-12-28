import { useCallback, useEffect, useState } from "react";
import SitemapApp from "./sitemap-editor/SitemapApp";
import SitemapAppPreview from "./sitemap-editor-preview/SitemapApp";
import CardSortHub from "./card-sort/CardSortHub";
import TakeCardSortStudy from "./card-sort/TakeStudy";
import TreeTestHub from "./tree-test/TreeTestHub";
import TakeTreeTestStudy from "./tree-test/TakeStudy";
import LandingPage from "./landing-page/LandingPage";
import AuthPage from "./auth/AuthPage";
import { useAuth } from "./card-sort/useAuth";
import Qarin from "./qarin/Qarin";
import ColorReplacer from "./shared/ColorReplacer";
import PlanLimitModal from "./shared/components/PlanLimitModal";
import OverlayScrollbar from "./shared/components/OverlayScrollbar";
import { restore as restoreColorReplacements, refresh as refreshColorReplacements } from "./shared/colorReplace";
import "./styles/app-tokens.css";
import "./styles/app-dark.css";
import "./styles/app-restyle.css"; // neutral palette + black buttons, loaded last so it wins

// The landing page saves the visitor's light/dark choice here; the Sitemap,
// Card Sort and Tree Test screens inherit it (see styles/app-dark.css).
const THEME_KEY = "sortly-landing-theme";
const savedThemeIsDark = () => {
  try { return localStorage.getItem(THEME_KEY) === "dark"; } catch { return false; }
};

// Each app lives at its own slug. Anything else (no slug, or an unknown one)
// is the landing page.
const VIEW_PATHS = { landing: "/", studio: "/sitemap", cardsort: "/card-sort", treetest: "/tree-test", signup: "/signup", login: "/login" };
// The three services need an account. Study links sent to participants don't.
const PROTECTED = ["studio", "cardsort", "treetest"];
// Where to go after signing up or logging in (?next=), limited to our own screens.
const nextView = () => {
  const next = new URLSearchParams(window.location.search).get("next");
  return PROTECTED.includes(next) ? next : "studio";
};
const viewFromPath = (pathname) => {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return Object.keys(VIEW_PATHS).find((v) => VIEW_PATHS[v] === clean) || "landing";
};

export default function App() {
  // Each view change is a real history entry, so the browser's Back/Forward
  // buttons move between the landing page and the app screens.
  const [view, setView] = useState(() => viewFromPath(window.location.pathname));
  const { user } = useAuth();

  // Signed-out visitors opening a service are sent to sign up, then brought back to it.
  useEffect(() => {
    if (user !== null || !PROTECTED.includes(view)) return;
    const q = new URLSearchParams(window.location.search);
    if (q.get("cardsort") || q.get("treetest") || q.get("preview")) return;
    window.history.replaceState({ view: "signup" }, "", `${VIEW_PATHS.signup}?next=${view}`);
    setView("signup");
  }, [user, view]);

  const finishAuth = useCallback(() => {
    const next = nextView();
    window.history.replaceState({ view: next }, "", VIEW_PATHS[next]);
    window.scrollTo(0, 0);
    setView(next);
  }, []);
  const closeAuth = useCallback(() => {
    window.history.replaceState({ view: "landing" }, "", VIEW_PATHS.landing);
    setView("landing");
  }, []);
  const switchAuthMode = useCallback((mode) => {
    window.history.replaceState({ view: mode }, "", `${VIEW_PATHS[mode]}?next=${nextView()}`);
    setView(mode);
  }, []);

  useEffect(() => {
    // An unknown slug is not an app: send it to the landing page ("/"), keeping any
    // query string (study links, ?preview=).
    const known = Object.values(VIEW_PATHS).includes(window.location.pathname.replace(/\/+$/, "") || "/");
    if (!known) window.history.replaceState({ view: "landing" }, "", "/" + window.location.search);
    else window.history.replaceState({ ...(window.history.state || {}), view }, "");
    const onPop = () => setView(viewFromPath(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Saved colour replacements (see shared/colorReplace.js): restore once on load, then
  // re-apply whenever the screen changes so newly mounted SVG / inline-styled nodes pick them up.
  useEffect(() => {
    const t = setTimeout(restoreColorReplacements, 0);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => { raf2 = requestAnimationFrame(refreshColorReplacements); });
    return () => { cancelAnimationFrame(raf1); cancelAnimationFrame(raf2); };
  }, [view]);

  // Dark theme for the app screens (not the landing page, which themes itself,
  // and not the standalone ?preview= pages). Study links shared with
  // participants follow the same saved choice and default to light.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const onAppScreen = !q.get("preview") && (q.get("cardsort") || q.get("treetest") || view !== "landing");
    const html = document.documentElement;
    const apply = () => html.classList.toggle("app-dark", Boolean(onAppScreen) && savedThemeIsDark());
    apply();
    const onStorage = (e) => { if (e.key === THEME_KEY) apply(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("sortly-theme", apply);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("sortly-theme", apply);
      html.classList.remove("app-dark");
    };
  }, [view]);

  // A shared study link (?cardsort=<studyId> or ?treetest=<studyId>) always
  // takes over the whole screen for the participant, regardless of app state.
  const params = new URLSearchParams(window.location.search);
  const sharedCardSortId = params.get("cardsort");
  const sharedTreeTestId = params.get("treetest");
  if (sharedCardSortId) {
    return <TakeCardSortStudy studyId={sharedCardSortId} />;
  }
  if (sharedTreeTestId) {
    return <TakeTreeTestStudy studyId={sharedTreeTestId} />;
  }

  // Design preview: a standalone dark/monochrome (design.md) restyle of the
  // Sitemap Editor, reading the same real boards as the live editor. Not
  // linked from any nav — reach it directly via ?preview=sitemap so the
  // live editor stays completely untouched.
  // Dev only: it opens every board with no account or paywall.
  if (import.meta.env.DEV && params.get("preview") === "sitemap") {
    return <SitemapAppPreview onNavigateApp={() => {}} />;
  }

  // Qarin recreation: reach it via ?preview=qarin (landing page untouched).
  if (params.get("preview") === "qarin") {
    return <Qarin />;
  }

  const navigate = (target) => {
    const next =
      target === "cardsort" ? "cardsort"
      : target === "treetest" ? "treetest"
      : target === "landing" ? "landing"
      : target === "login" || target === "signup" ? target
      : "studio";
    if (next === view) return;
    // Signed out and heading into a service: open the sign-up modal right where they are.
    if (user === null && PROTECTED.includes(next)) {
      window.history.pushState({ view: "signup" }, "", `${VIEW_PATHS.signup}?next=${next}`);
      setView("signup");
      return;
    }
    window.history.pushState({ view: next }, "", VIEW_PATHS[next]);
    window.scrollTo(0, 0);
    setView(next);
  };

  // The colour tool's floating button is hidden; open any page with ?colors to bring it back.
  const showColorTool = params.has("colors");
  const withTool = (screen) => (<>{screen}<PlanLimitModal /><OverlayScrollbar />{showColorTool && <ColorReplacer />}</>);

  // Log in and sign up are a modal over the landing page, which stays mounted underneath.
  if (view === "landing" || view === "signup" || view === "login") {
    return withTool(
      <>
        <LandingPage onGetStarted={navigate} />
        {view !== "landing" && (
          <AuthPage mode={view} onSwitchMode={switchAuthMode} onDone={finishAuth} onClose={closeAuth} />
        )}
      </>
    );
  }

  // Still resolving the session, or about to be redirected to sign up.
  if (!user) return null;

  if (view === "cardsort") {
    return withTool(<CardSortHub onNavigate={navigate} />);
  }

  if (view === "treetest") {
    return withTool(<TreeTestHub onNavigate={navigate} />);
  }

  return withTool(<SitemapApp onNavigateApp={navigate} />);
}
