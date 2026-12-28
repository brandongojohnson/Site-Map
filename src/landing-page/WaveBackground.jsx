import React, { useEffect, useRef } from 'react';

// Animated WebGL wave surface behind the hero (Three.js + custom shaders, after
// florentstroppa.com/shaders/waves): a plane displaced in the vertex shader by
// layered sines plus simplex noise, shaded by elevation with fresnel and fog.
// Recoloured to the page's blue accent, and fogged into the page background
// so it blends in light and dark mode.
//
// three.js is loaded on demand so it never delays the first paint. The loop
// pauses while the hero is off-screen or the tab is hidden, and reduced-motion
// visitors get a single still frame.

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPointSize;
  uniform float uAmplitude;
  uniform float uFrequency;
  varying vec3 vPosition;
  varying vec3 vNormal;
  varying float vElevation;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  float height(vec2 xz) {
    float wave1 = sin(xz.x * uFrequency + uTime) * cos(xz.y * uFrequency * 0.8 + uTime * 0.7);
    float wave2 = sin(xz.x * uFrequency * 2.0 + uTime * 1.3) * 0.5;
    float wave3 = snoise(vec3(xz * uFrequency * 0.3, uTime * 0.5));
    return (wave1 + wave2 + wave3) * uAmplitude;
  }

  void main() {
    vec3 pos = position;
    float e = height(pos.xz);
    pos.y += e;
    vElevation = e;
    vPosition = pos;

    // normal from neighbouring samples
    float d = 0.25;
    float hx = height(pos.xz + vec2(d, 0.0)) - height(pos.xz - vec2(d, 0.0));
    float hz = height(pos.xz + vec2(0.0, d)) - height(pos.xz - vec2(0.0, d));
    vNormal = normalize(vec3(-hx, 2.0 * d, -hz));

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = uPointSize;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uBg;
  uniform float uLight;
  uniform float uIsPoints;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uPeak;
  varying vec3 vPosition;
  varying vec3 vNormal;
  varying float vElevation;

  void main() {
    vec3 deep = uDeep;
    vec3 mid  = uMid;
    vec3 peak = uPeak;
    vec3 foam = mix(uPeak, vec3(1.0), 0.6);
    if (uIsPoints > 0.5 && length(gl_PointCoord - 0.5) > 0.5) discard;   // round dots

    float t = clamp((vElevation + 4.0) / 8.0, 0.0, 1.0);
    vec3 color = t < 0.4 ? mix(deep, mid, t / 0.4)
               : t < 0.7 ? mix(mid, peak, (t - 0.4) / 0.3)
               : mix(peak, foam, (t - 0.7) / 0.3);

    vec3 lightDir = normalize(vec3(1.0, 2.0, 1.0));
    float diffuse = max(dot(vNormal, lightDir), 0.0);
    color *= 0.3 + diffuse * 0.7;

    vec3 viewDir = normalize(cameraPosition - vPosition);
    float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 3.0);
    color += fresnel * 0.25;

    // keep it a backdrop: dimmer in dark mode, softer in light mode
    color *= mix(0.55, 0.9, uLight);

    // fog into the page background
    float depth = gl_FragCoord.z / gl_FragCoord.w;
    float fog = 1.0 - exp(-depth * 0.018);
    color = mix(color, uBg, fog);

    // the far edge of the plane dissolves instead of ending in a hard line, wherever the horizon sits
    float alpha = 1.0 - smoothstep(30.0, 54.0, depth);

    gl_FragColor = vec4(color, alpha);
  }
`;

export const WAVE_DEFAULTS = {
  visible: false, // off by default: the page is plain white like the reference site; the admin panel can turn a backdrop on
  style: 'ribs', // 'ribs' (the UXFirm Wave) | 'columns' (fluted glass) | 'beams' (light curtain) | 'waves' (3D surface)
  rev: 4, // bump to move saved settings onto a new default style
  // ribs only: the values published on the UXFirm site
  ribWidth: 39,
  ribHeight: 0.64,
  ribSpeed: 1.7,
  ribBrightness: 0.5,
  ribDepth: 0,
  ribRefraction: 0.6,
  ribGrain: 2.8,
  ribColors: ['#0c3550', '#1fc4dc', '#1c8f7e', '#4fe3f2'], // deep, main, accent, glow
  // columns only
  colWidth: 150,
  colBrightness: 1,
  colEdges: 1,
  colRefraction: 0.6,
  colGrain: 1,
  colColors: ['#1f5e69', '#5ecca8', '#9e99e3', '#a18059'], // top left, top right, bottom, corner
  // beams only
  beamLayout: 'pair', // 'pair' | 'center' | 'wall'
  beamIntensity: 1.9,
  beamHeight: 0.5,
  beamSpread: 0.38,
  beamWidth: 0.11,
  beamDensity: 9,
  beamSharpness: 1.6,
  beamSway: 0.02,
  beamFloor: 0.22,
  beamCore: 0.55,
  // waves only
  amplitude: 2.0,
  frequency: 0.5,
  speed: 1.0,
  horizon: 0.5, // 0 = horizon low on the screen, 1 = high (more of the hero covered by waves)
  mode: 'surface', // 'surface' | 'points'
  colors: ['#010f38', '#0163e0', '#18acfe'], // low -> mid -> high
};
const hexToVec = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};

const BG_DARK = [10 / 255, 10 / 255, 10 / 255];
const BG_LIGHT = [250 / 255, 250 / 255, 250 / 255];

const WaveBackground = ({ light = false, settings = WAVE_DEFAULTS }) => {
  const hostRef = useRef(null);
  const apiRef = useRef(null); // lets the theme effect reach the live material
  const lightRef = useRef(light);
  lightRef.current = light;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let disposed = false;
    let cleanup = () => {};

    import('three').then((THREE) => {
      if (disposed) return;
      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      } catch {
        return; // no WebGL: the page simply has no backdrop
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      host.appendChild(renderer.domElement);
      renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 300);
      camera.position.set(0, 9, 24);
      camera.lookAt(0, -1, 0);

      const geometry = new THREE.PlaneGeometry(90, 60, 180, 120);
      geometry.rotateX(-Math.PI / 2);
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uAmplitude: { value: settingsRef.current.amplitude },
          uFrequency: { value: settingsRef.current.frequency },
          uPointSize: { value: 2.5 },
          uIsPoints: { value: 0 },
          uDeep: { value: new THREE.Vector3(...hexToVec(settingsRef.current.colors[0])) },
          uMid: { value: new THREE.Vector3(...hexToVec(settingsRef.current.colors[1])) },
          uPeak: { value: new THREE.Vector3(...hexToVec(settingsRef.current.colors[2])) },
          uBg: { value: new THREE.Vector3(...BG_DARK) },
          uLight: { value: 0 },
        },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        side: THREE.DoubleSide,
        transparent: true,
      });
      const surface = new THREE.Mesh(geometry, material);
      const points = new THREE.Points(geometry, material);
      scene.add(surface);
      scene.add(points);

      // push the current settings into the live scene (called on every change)
      const apply = (st) => {
        const u = material.uniforms;
        camera.lookAt(0, 6 - st.horizon * 14, 0); // tilt: a higher horizon looks further down at the waves
        u.uAmplitude.value = st.amplitude;
        u.uFrequency.value = st.frequency;
        u.uDeep.value.set(...hexToVec(st.colors[0]));
        u.uMid.value.set(...hexToVec(st.colors[1]));
        u.uPeak.value.set(...hexToVec(st.colors[2]));
        const isPoints = st.mode === 'points';
        u.uIsPoints.value = isPoints ? 1 : 0;
        u.uPointSize.value = Math.max(1.5, 2.5 * Math.min(window.devicePixelRatio || 1, 1.5));
        surface.visible = !isPoints;
        points.visible = isPoints;
      };
      apply(settingsRef.current);

      const setTheme = (isLight) => {
        material.uniforms.uBg.value.set(...(isLight ? BG_LIGHT : BG_DARK));
        material.uniforms.uLight.value = isLight ? 1 : 0;
      };
      apiRef.current = { setTheme, apply, render: () => renderer.render(scene, camera) };
      setTheme(lightRef.current);

      const resize = () => {
        const w = host.clientWidth || 1;
        const h = host.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(() => { resize(); renderer.render(scene, camera); });
      ro.observe(host);

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let visible = true;
      let raf = 0;
      const clock = new THREE.Clock();
      const frame = () => {
        raf = 0;
        if (disposed || !visible || document.hidden) return;
        material.uniforms.uTime.value += clock.getDelta() * 0.5 * settingsRef.current.speed;
        renderer.render(scene, camera);
        raf = requestAnimationFrame(frame);
      };
      const start = () => { if (!raf && !reduce) { clock.getDelta(); raf = requestAnimationFrame(frame); } };

      material.uniforms.uTime.value = 4; // a pleasant still frame for reduced motion
      renderer.render(scene, camera);

      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) start();
      });
      io.observe(host);
      const onVis = () => { if (!document.hidden) start(); };
      document.addEventListener('visibilitychange', onVis);
      start();

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        renderer.domElement.remove();
        apiRef.current = null;
      };
    });

    return () => { disposed = true; cleanup(); };
  }, []);

  // theme changes: recolour the fog / brightness without rebuilding anything
  useEffect(() => {
    const api = apiRef.current;
    if (api) { api.setTheme(light); api.render(); }
  }, [light]);

  // settings changes: update uniforms in place; redraw so the still (reduced-motion) frame follows too
  useEffect(() => {
    const api = apiRef.current;
    if (api) { api.apply(settings); api.render(); }
  }, [settings]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="wave-bg"
    />
  );
};

export default WaveBackground;
