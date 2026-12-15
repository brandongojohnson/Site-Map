import React, { useEffect, useRef } from 'react';
import { WAVE_DEFAULTS } from './WaveBackground';

// Animated "light curtain" behind the hero: streaky vertical beams rising from the
// bottom, gathered into two glowing columns left and right with a darker dome in the
// middle. One full-screen fragment shader on raw WebGL (no three.js), so it is cheap.
// Uses the wave settings' speed and its mid / high colours. The loop pauses while the
// hero is off-screen or the tab is hidden; reduced-motion visitors get a still frame.

const VERTEX = `
  attribute vec2 aPos;
  void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAGMENT = `
  precision highp float;
  uniform vec2 uRes;
  uniform float uTime;
  uniform vec3 uMid;
  uniform vec3 uPeak;
  uniform float uLight;
  uniform float uLayout;     // 0 = pair of columns, 1 = single centre column, 2 = full-width wall
  uniform float uSpread;     // pair: distance of each column from the centre (0..0.5 of the width)
  uniform float uWidth;      // column width (fraction of the width)
  uniform float uHeight;     // 0..1, how far up the light climbs
  uniform float uIntensity;  // overall brightness
  uniform float uDensity;    // px between streaks
  uniform float uSharp;      // streak contrast
  uniform float uSway;       // how far the columns drift side to side
  uniform float uFloor;      // glow across the floor between the columns
  uniform float uCore;       // white-hot core near the floor

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float lobe(float x, float c, float w) { return exp(-pow((x - c) / w, 2.0)); }

  void main() {
    vec2 uv = gl_FragCoord.xy / uRes;          // y = 0 at the bottom
    float t = uTime;
    float x = uv.x, y = uv.y;
    float cols = uRes.x / max(uDensity, 1.0);

    // vertical streaks: fine noise across x, stretched tall and drifting upward
    float fine = vnoise(vec2(x * cols, y * 1.2 - t * 0.35));
    float coarse = vnoise(vec2(x * cols * 0.28, t * 0.12));
    float streaks = 0.25 + 0.75 * pow(fine * 0.55 + coarse * 0.45, uSharp);

    // the columns of light, by layout
    float lobes;
    if (uLayout < 0.5) {
      lobes = lobe(x, 0.5 - uSpread + uSway * sin(t * 0.21), uWidth)
            + lobe(x, 0.5 + uSpread + uSway * sin(t * 0.17 + 1.7), uWidth);
    } else if (uLayout < 1.5) {
      lobes = lobe(x, 0.5 + uSway * sin(t * 0.19), uWidth * 1.4);
    } else {
      lobes = 0.55 + 0.45 * vnoise(vec2(x * 6.0 + uSway * 20.0 * sin(t * 0.13), t * 0.1));
    }
    lobes *= 0.85 + 0.15 * sin(t * 0.5 + x * 6.0);
    float floorGlow = uFloor * exp(-pow((x - 0.5) / 0.35, 2.0));

    // light falls off upward; the columns reach higher than the gaps between them
    float edge = clamp(lobes, 0.0, 1.0);
    float h = uHeight - 0.5;
    float reach = (0.1 + 0.3 * lobes + 0.06 * floorGlow) * (0.4 + 1.2 * uHeight);
    float rise = exp(-y / reach) * smoothstep(0.6 + 0.25 * edge + h * 0.7, 0.28 + 0.2 * edge + h * 0.5, y);

    float I = rise * (lobes + floorGlow) * streaks;
    I = clamp(I * uIntensity * mix(1.0, 0.58, uLight), 0.0, 1.0);

    vec3 col = mix(uMid, uPeak, smoothstep(0.05, 0.6, I));
    col += vec3(0.55, 0.9, 1.0) * pow(I, 2.5) * uCore;   // hot core near the floor
    gl_FragColor = vec4(col * I, I);                      // premultiplied alpha
  }
`;

export const BEAM_LAYOUTS = ['pair', 'center', 'wall'];

const hexToVec = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};

const compile = (gl, type, src) => {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn('BeamsBackground shader:', gl.getShaderInfoLog(s));
    return null;
  }
  return s;
};

const BeamsBackground = ({ light = false, settings = WAVE_DEFAULTS }) => {
  const hostRef = useRef(null);
  const apiRef = useRef(null);
  const lightRef = useRef(light);
  lightRef.current = light;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return undefined; // no WebGL: no backdrop
    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) return undefined;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);
    host.appendChild(canvas);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const u = (n) => gl.getUniformLocation(prog, n);
    const uRes = u('uRes'), uTime = u('uTime'), uMid = u('uMid'), uPeak = u('uPeak'), uLight = u('uLight');
    let time = 6; // a pleasant still frame for reduced motion

    const render = () => {
      gl.uniform1f(uTime, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const beamU = {
      uSpread: 'beamSpread', uWidth: 'beamWidth', uHeight: 'beamHeight', uIntensity: 'beamIntensity',
      uDensity: 'beamDensity', uSharp: 'beamSharpness', uSway: 'beamSway', uFloor: 'beamFloor', uCore: 'beamCore',
    };
    const beamLoc = Object.fromEntries(Object.keys(beamU).map((n) => [n, u(n)]));
    const uLayout = u('uLayout');
    const apply = (st) => {
      gl.uniform3fv(uMid, hexToVec(st.colors[1]));
      gl.uniform3fv(uPeak, hexToVec(st.colors[2]));
      gl.uniform1f(uLayout, BEAM_LAYOUTS.indexOf(st.beamLayout ?? WAVE_DEFAULTS.beamLayout));
      Object.entries(beamU).forEach(([n, key]) => gl.uniform1f(beamLoc[n], st[key] ?? WAVE_DEFAULTS[key]));
    };
    const setTheme = (isLight) => gl.uniform1f(uLight, isLight ? 1 : 0);
    apply(settingsRef.current);
    setTheme(lightRef.current);
    apiRef.current = { apply, setTheme, render };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(host.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(host.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    resize();
    render();
    const ro = new ResizeObserver(() => { resize(); render(); });
    ro.observe(host);

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = true;
    let raf = 0;
    let last = 0;
    const frame = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      time += dt * settingsRef.current.speed;
      render();
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf && !reduce) { last = 0; raf = requestAnimationFrame(frame); } };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
    io.observe(host);
    const onVis = () => { if (!document.hidden) start(); };
    document.addEventListener('visibilitychange', onVis);
    start();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      canvas.remove();
      apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    const api = apiRef.current;
    if (api) { api.setTheme(light); api.render(); }
  }, [light]);

  useEffect(() => {
    const api = apiRef.current;
    if (api) { api.apply(settings); api.render(); }
  }, [settings]);

  return <div ref={hostRef} aria-hidden="true" className="beams-bg" />;
};

export default BeamsBackground;
