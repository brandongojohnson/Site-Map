import React, { useEffect, useRef } from 'react';
import { WAVE_DEFAULTS } from './WaveBackground';

// The two beam styles from the Brandon-UXFirm hero, with film grain: "ribs" (its
// published Wave look: fine tapered ribs in a wave of light rising from the bottom) and
// "columns" (wide fluted-glass beams over drifting coloured lights). The loop
// pauses while off-screen or the tab is hidden; reduced-motion visitors get a still.

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
uniform float uBeams;
uniform float uLight;
uniform vec3 uColors[4];
uniform float uBrightness;
uniform float uEdges;
uniform float uRefraction;
uniform float uGrain;
uniform float uExtent; // canvas height in first screens (1 = no bleed below the hero)
uniform float uHeight;
uniform int uStyle;    // 0 = columns, 1 = ribs
out vec4 outColor;

// No sin(): it loses precision at large pixel coordinates and turns the grain into stripes
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// Soft elliptical light that drifts and breathes
vec3 light(vec3 base, vec2 p, vec2 centre, vec2 radius, vec3 colour, float phase) {
  centre += vec2(sin(uTime * 0.23 + phase) * 0.09, cos(uTime * 0.19 + phase * 1.7) * 0.08);
  // Widen the lights on narrow screens so they still read
  radius.x *= clamp(1.3 * uResolution.y / uExtent / uResolution.x, 1.0, 2.2);
  float d = length((p - centre) / radius);
  float a = exp(-d * d * 1.9) * (0.86 + 0.14 * sin(uTime * 0.41 + phase * 2.3));
  return mix(base, colour, clamp(a * uBrightness, 0.0, 1.0) * mix(1.0, 0.6, uLight));
}

// Fine tapered ribs inside a wave of light rising from the bottom of the first screen
vec3 wave(vec2 uv, vec3 bg) {
  float column = uv.x * uBeams;
  float across = fract(column);
  float up = 1.0 - uv.y;
  // Each rib bends the light behind it slightly
  float x = uv.x + (across - 0.5) * uRefraction * 0.05;
  float t = uTime * 0.45;

  float crest = uHeight * (0.68
    + 0.22 * sin(x * 3.4 + t * 0.9)
    + 0.14 * sin(x * 7.1 - t * 1.3 + 1.7));
  float depth = up / max(crest, 0.05);
  float body = 1.0 - smoothstep(0.2, 1.15, depth);

  float hot = 0.5 + 0.35 * sin(x * 8.0 - t * 1.1) + 0.15 * sin(x * 17.0 + t * 0.7 + 2.0);
  float blend = 0.5 + 0.5 * sin(x * 4.3 + t * 0.6 + 4.0);

  vec3 tone = mix(uColors[1], uColors[2], blend * blend);
  tone = mix(uColors[0], tone, smoothstep(0.1, 0.75, hot));
  tone = mix(tone, uColors[3], smoothstep(0.65, 1.0, hot) * (1.0 - smoothstep(0.0, 0.6, depth)));

  vec3 colour = mix(bg, tone, clamp(body * uBrightness, 0.0, 1.0) * mix(1.0, 0.45, uLight));

  // Shade across the rib
  colour = mix(colour, bg, (1.0 - across) * 0.3 * uEdges * body);

  // Dark wedge between ribs: a point near the crest, widest at the bottom
  float soft = uBeams / uResolution.x;
  float halfWidth = 0.24 * (1.0 - smoothstep(0.0, 0.95, depth));
  float gap = 1.0 - smoothstep(halfWidth - soft, halfWidth + soft, min(across, 1.0 - across));
  colour = mix(colour, bg, clamp(gap * uEdges * 0.82 * smoothstep(0.0, 0.04, halfWidth), 0.0, 1.0));

  return colour;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  uv.y = (1.0 - uv.y) * uExtent; // 0..1 is the first screen, beyond that the bleed
  // the page background, so the beams blend into it
  vec3 bg = mix(vec3(10.0 / 255.0), vec3(250.0 / 255.0), uLight);

  float column = uv.x * uBeams;
  float index = floor(column);
  float across = fract(column);

  // Each beam samples a squeezed slice of the light field, like fluted glass
  vec2 p = vec2(
    (index + 0.5 + (across - 0.5) * (1.0 - uRefraction)) / uBeams,
    uv.y + 0.045 * sin(uTime * 0.55 + index * 1.9)
  );

  vec3 colour = bg;
  colour = light(colour, p, vec2(0.03, 0.02), vec2(0.20, 0.34), uColors[0], 0.0);
  colour = light(colour, p, vec2(0.83, 0.25), vec2(0.21, 0.44), uColors[1], 2.1);
  colour = light(colour, p, vec2(0.47, 1.05), vec2(0.21, 0.44), uColors[2], 4.2);
  colour = light(colour, p, vec2(1.02, 0.97), vec2(0.15, 0.30), uColors[3], 5.6);

  float lit = distance(colour, bg);
  float side = uLight > 0.5 ? -1.0 : 1.0;

  // Brightness ramp across each beam gives the hard vertical edges
  colour += side * lit * (across - 0.5) * 0.16 * uEdges;

  // A slow highlight travelling up each beam
  float travel = fract(uTime * (0.045 + 0.03 * hash(vec2(index, 1.0))) + hash(vec2(index, 7.0)));
  float band = (1.0 - uv.y - (travel * 1.8 - 0.4)) * 5.0;
  colour += side * lit * exp(-band * band) * 0.2;

  // The beams run on into the next section, each column dying away at its own slowly breathing length
  float tail = max(uExtent - 1.0, 0.001) * (0.5 + 0.45 * hash(vec2(index, 3.0)) + 0.05 * sin(uTime * 0.3 + index * 2.1));
  float fade = 1.0 - smoothstep(0.78, 1.0 + tail, uv.y);
  if (uStyle == 1) {
    // ribs are too fine to end one by one: their tail follows a smooth moving edge instead
    float edge = 0.75 + 0.15 * sin(uv.x * 7.0 + uTime * 0.27) + 0.1 * sin(uv.x * 17.0 - uTime * 0.18);
    colour = wave(uv, bg);
    fade = 1.0 - smoothstep(0.82, 1.0 + max(uExtent - 1.0, 0.001) * edge, uv.y);
  }
  colour = mix(bg, colour, fade);

  // Film grain, also hides gradient banding
  colour += (hash(gl_FragCoord.xy) - 0.5) * 0.035 * uGrain * fade;

  outColor = vec4(clamp(colour, 0.0, 1.0), 1.0);
}`;

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

const ColumnsBackground = ({ light = false, settings = WAVE_DEFAULTS }) => {
  const canvasRef = useRef(null);
  const lightRef = useRef(light);
  const settingsRef = useRef(settings);
  const redrawRef = useRef(null);

  // Read through refs so changing a setting redraws without rebuilding the WebGL program
  useEffect(() => {
    lightRef.current = light;
    settingsRef.current = settings;
    redrawRef.current?.();
  }, [light, settings]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl2', { antialias: false, depth: false, stencil: false });
    if (!gl) return undefined; // no WebGL2: the page simply has no backdrop

    const program = gl.createProgram();
    const shaders = [compile(gl, gl.VERTEX_SHADER, VERTEX), compile(gl, gl.FRAGMENT_SHADER, FRAGMENT)];
    shaders.forEach((s) => gl.attachShader(program, s));
    gl.linkProgram(program);
    shaders.forEach((s) => gl.deleteShader(s));
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('ColumnsBackground shader failed to link:', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return undefined;
    }

    const u = Object.fromEntries(
      ['uResolution', 'uTime', 'uBeams', 'uLight', 'uColors', 'uBrightness', 'uEdges', 'uRefraction', 'uGrain', 'uExtent', 'uHeight', 'uStyle']
        .map((n) => [n, gl.getUniformLocation(program, n)]),
    );
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');

    let cssWidth = 1;
    let extent = 1;
    let time = 0;
    let last = 0;
    let frameId = 0;
    let visible = true;

    const draw = () => {
      const s = { ...WAVE_DEFAULTS, ...settingsRef.current };
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.uniform2f(u.uResolution, canvas.width, canvas.height);
      gl.uniform1f(u.uTime, time);
      const ribs = s.style === 'ribs';
      // columns divide the width evenly; ribs keep their exact pixel size
      gl.uniform1f(u.uBeams, ribs ? cssWidth / s.ribWidth : Math.max(3, Math.round(cssWidth / s.colWidth)));
      gl.uniform1i(u.uStyle, ribs ? 1 : 0);
      gl.uniform1f(u.uHeight, s.ribHeight);
      gl.uniform1f(u.uLight, lightRef.current ? 1 : 0);
      gl.uniform3fv(u.uColors, (ribs ? s.ribColors : s.colColors).flatMap(toRgb));
      gl.uniform1f(u.uBrightness, ribs ? s.ribBrightness : s.colBrightness);
      gl.uniform1f(u.uEdges, ribs ? s.ribDepth : s.colEdges);
      gl.uniform1f(u.uRefraction, ribs ? s.ribRefraction : s.colRefraction);
      gl.uniform1f(u.uGrain, ribs ? s.ribGrain : s.colGrain);
      gl.uniform1f(u.uExtent, extent);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // Animate only while on screen, in a visible tab, with motion allowed
    let frame;
    const wake = () => {
      if (!frameId && visible && !document.hidden && !still.matches) frameId = requestAnimationFrame(frame);
    };
    frame = (now) => {
      frameId = 0;
      const { style, speed, ribSpeed } = { ...WAVE_DEFAULTS, ...settingsRef.current };
      if (last) time += Math.min((now - last) / 1000, 0.05) * (style === 'ribs' ? ribSpeed : speed);
      last = now;
      draw();
      wake();
    };
    const pause = () => {
      cancelAnimationFrame(frameId);
      frameId = 0;
      last = 0;
    };
    const sync = () => { pause(); draw(); wake(); };
    const resize = () => {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      // full device pixel ratio is expensive and invisible on a soft background
      const ratio = Math.min(window.devicePixelRatio || 1, width < 768 ? 1 : 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      cssWidth = width;
      // the canvas overhangs the first screen (its wrapper's parent); tell the shader by how much
      const screen = canvas.parentElement?.parentElement?.clientHeight;
      extent = screen ? Math.max(1, height / screen) : 1;
      draw();
    };

    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas);
    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else pause();
    });
    viewObserver.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    still.addEventListener('change', sync);
    redrawRef.current = draw;
    resize();
    wake();

    return () => {
      pause();
      redrawRef.current = null;
      sizeObserver.disconnect();
      viewObserver.disconnect();
      document.removeEventListener('visibilitychange', sync);
      still.removeEventListener('change', sync);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <div aria-hidden="true" className="sh-bg">
      <canvas ref={canvasRef} />
    </div>
  );
};

export default ColumnsBackground;
