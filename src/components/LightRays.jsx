import { useEffect, useRef } from 'react';
import { Renderer, Program, Triangle, Mesh } from 'ogl';
import { reducedMotion } from '../lib/motion';
import './light-rays.css';

const VERT = `attribute vec2 position; varying vec2 vUv; void main(){ vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }`;
const FRAG = `precision highp float;
uniform float iTime; uniform vec2 iResolution; uniform vec2 rayPos; uniform vec2 rayDir; uniform vec3 raysColor;
uniform float raysSpeed; uniform float lightSpread; uniform float rayLength; uniform float fadeDistance; uniform float intensity;
float rayStrength(vec2 src, vec2 refDir, vec2 coord, float seedA, float seedB, float speed) {
  vec2 d = coord - src; vec2 dn = normalize(d);
  float c = dot(dn, refDir);
  float spread = pow(max(c, 0.0), 1.0 / max(lightSpread, 0.001));
  float dist = length(d);
  float maxD = iResolution.x * rayLength;
  float lenFall = clamp((maxD - dist) / maxD, 0.0, 1.0);
  float fade = clamp((iResolution.x * fadeDistance - dist) / (iResolution.x * fadeDistance), 0.5, 1.0);
  float base = clamp((0.45 + 0.15 * sin(c * seedA + iTime * speed)) + (0.3 + 0.2 * cos(-c * seedB + iTime * speed)), 0.0, 1.0);
  return base * lenFall * fade * spread;
}
void main() {
  vec2 coord = vec2(gl_FragCoord.x, iResolution.y - gl_FragCoord.y);
  float r1 = rayStrength(rayPos, rayDir, coord, 36.2214, 21.11349, 1.5 * raysSpeed);
  float r2 = rayStrength(rayPos, rayDir, coord, 22.3991, 18.0234, 1.1 * raysSpeed);
  float s = clamp((r1 * 0.5 + r2 * 0.4) * intensity, 0.0, 1.0);
  gl_FragColor = vec4(raysColor * s, s);
}`;

const rgb = hex => { const n = parseInt(hex.replace('#', ''), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

/**
 * Soft rays of light falling from the top of the container (the "Light Rays" background from React Bits, via ogl).
 * Slow by default; with reduced motion it draws a single still frame.
 */
export default function LightRays({ color = '#1d4fb8', speed = 0.5, spread = 0.7, length = 1.1, fade = 1.0, intensity = 0.9, origin = 0.5, className = '' }) {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let renderer, raf = 0, visible = true, ro, io;
    try {
      renderer = new Renderer({ alpha: true, premultipliedAlpha: true, dpr: Math.min(window.devicePixelRatio || 1, 1.5) });
    } catch { return; }  // no WebGL: the page simply keeps its plain background
    const gl = renderer.gl;
    gl.clearColor(0, 0, 0, 0);
    el.appendChild(gl.canvas);
    const uniforms = {
      iTime: { value: 0 }, iResolution: { value: [1, 1] }, rayPos: { value: [0, 0] }, rayDir: { value: [0, 1] },
      raysColor: { value: rgb(color) }, raysSpeed: { value: speed }, lightSpread: { value: spread },
      rayLength: { value: length }, fadeDistance: { value: fade }, intensity: { value: intensity },
    };
    const mesh = new Mesh(gl, { geometry: new Triangle(gl), program: new Program(gl, { vertex: VERT, fragment: FRAG, uniforms }) });
    const still = reducedMotion();
    const draw = t => { uniforms.iTime.value = t * 0.001; renderer.render({ scene: mesh }); };
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h);
      const dpr = renderer.dpr;
      uniforms.iResolution.value = [w * dpr, h * dpr];
      uniforms.rayPos.value = [origin * w * dpr, -0.2 * h * dpr];
      if (still) draw(4000);
    };
    const loop = t => { if (visible) draw(t); raf = requestAnimationFrame(loop); };
    resize();
    ro = new ResizeObserver(resize); ro.observe(el);
    if (!still) {
      io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(el);
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf); ro?.disconnect(); io?.disconnect();
      el.removeChild(gl.canvas);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [color, speed, spread, length, fade, intensity, origin]);
  return <div ref={box} className={`light-rays ${className}`} aria-hidden="true" />;
}
