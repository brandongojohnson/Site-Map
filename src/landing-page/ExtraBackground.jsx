import React, { Suspense, lazy } from 'react';

// The other three backgrounds from the Brandon-UXFirm hero (components copied unchanged
// into ./backgrounds), with the same props it uses. Each loads only when selected.
const GradientASCII = lazy(() => import('./backgrounds/GradientASCII'));
const Prism = lazy(() => import('./backgrounds/Prism'));
const Galaxy = lazy(() => import('./backgrounds/Galaxy'));

export const EXTRA_STYLES = ['ascii', 'prism', 'galaxy'];

const ExtraBackground = ({ style, light = false }) => {
  // full device pixel ratio is expensive on phones and invisible on these backgrounds
  const dpr = window.matchMedia('(max-width: 768px)').matches ? 1 : undefined;
  return (
    <div aria-hidden="true" className={`sh-bg sh-bg--${style}`}>
      <Suspense fallback={null}>
        {style === 'ascii' && (
          <GradientASCII
            dpr={dpr}
            lightMode={light}
            shape="rise"
            characters=" .·•●"
            clickEffect="burst"
            cellSize={8}
            density={0.05}
            glyphOpacity={1}
            gradientOpacity={0.82}
            glow={0.75}
            depthOfField={0.33}
          />
        )}
        {style === 'prism' && <Prism dpr={dpr} timeScale={0.15} scale={3} lightMode={light} />}
        {style === 'galaxy' && (
          <Galaxy
            dpr={dpr}
            hueShift={167}
            saturation={0.32}
            density={1.6}
            glowIntensity={0.34}
            flareIntensity={1.65}
            starSpeed={1.85}
            speed={0.75}
            mouseRepulsion={false}
            repulsionStrength={2.7}
            lightMode={light}
          />
        )}
      </Suspense>
    </div>
  );
};

export default ExtraBackground;
