import { useEffect, useRef, useCallback } from "react";
import * as THREE from "three";

// ─── Shaders ────────────────────────────────────────────────────────────────

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * The video is split vertically:
 *   top    half (v: 0.5 → 1.0 in Three.js UV space) = RGB color
 *   bottom half (v: 0.0 → 0.5)                      = depth map (R channel)
 *
 * Mouse offset:  bright depth (close) moves MORE  →  parallax illusion
 */
const FRAG = /* glsl */ `
  uniform sampler2D uVideo;
  uniform vec2  uMouse;      // -1..1 relative to card center
  uniform float uStrength;
  uniform float uAspect;     // canvas width / height
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    // ── Sample depth from the bottom half ──────────────────────────────
    vec2 depthUv  = vec2(vUv.x, vUv.y * 0.5);
    float depth   = texture2D(uVideo, depthUv).r;

    // ── Soft vignette on the displacement (edges shift less) ───────────
    vec2 centered = vUv - 0.5;
    float vignette = 1.0 - smoothstep(0.3, 0.75, length(centered * vec2(uAspect, 1.0)));
    float d = depth * vignette;

    // ── Displace color UV with mouse + subtle idle breathing ───────────
    vec2 idle     = vec2(sin(uTime * 0.4) * 0.003, cos(uTime * 0.3) * 0.002);
    vec2 offset   = uMouse * d * uStrength + idle * d;

    vec2 colorUv  = vec2(vUv.x + offset.x, vUv.y * 0.5 + 0.5 + offset.y);
    colorUv       = clamp(colorUv, vec2(0.0, 0.5), vec2(1.0, 1.0));

    // ── Sample color ───────────────────────────────────────────────────
    vec4 col = texture2D(uVideo, colorUv);

    // ── Subtle depth-based darkening on the far plane ──────────────────
    float fog = mix(0.85, 1.0, depth);
    gl_FragColor = vec4(col.rgb * fog, col.a);
  }
`;

// ─── Component ──────────────────────────────────────────────────────────────

export default function DepthVideoCanvas({
  src,
  active = false,
  strength = 0.04,
  className = "",
  style = {},
}) {
  const containerRef = useRef(null);
  const canvasRef    = useRef(null);
  const videoRef     = useRef(null);
  const stateRef     = useRef({
    renderer: null,
    uniforms: null,
    mouse:    { x: 0, y: 0 },
    target:   { x: 0, y: 0 },
    raf:      null,
    running:  false,
  });

  // ── Init Three.js ──────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas    = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const s = stateRef.current;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    s.renderer = renderer;

    const scene  = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 10);
    camera.position.z = 1;

    // Video element (hidden, driven by Three.js texture)
    const video      = document.createElement("video");
    video.src        = src;
    video.muted      = true;
    video.loop       = true;
    video.playsInline = true;
    video.preload    = "metadata";
    videoRef.current = video;

    const texture          = new THREE.VideoTexture(video);
    texture.minFilter      = THREE.LinearFilter;
    texture.magFilter      = THREE.LinearFilter;
    texture.colorSpace     = THREE.SRGBColorSpace;

    const { width, height } = container.getBoundingClientRect();

    const uniforms = {
      uVideo:    { value: texture },
      uMouse:    { value: new THREE.Vector2(0, 0) },
      uStrength: { value: strength },
      uAspect:   { value: width / Math.max(height, 1) },
      uTime:     { value: 0 },
    };
    s.uniforms = uniforms;

    const material = new THREE.ShaderMaterial({
      vertexShader:   VERT,
      fragmentShader: FRAG,
      uniforms,
    });

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    scene.add(mesh);

    // Resize observer
    const ro = new ResizeObserver(() => {
      const r = container.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
      uniforms.uAspect.value = r.width / Math.max(r.height, 1);
    });
    ro.observe(container);
    renderer.setSize(width, height, false);

    // Render loop
    s.running = true;
    const tick = (t) => {
      if (!s.running) return;
      s.raf = requestAnimationFrame(tick);

      // Smooth mouse lerp
      const mu = uniforms.uMouse.value;
      mu.x += (s.target.x - mu.x) * 0.07;
      mu.y += (s.target.y - mu.y) * 0.07;

      uniforms.uTime.value = t * 0.001;
      texture.needsUpdate  = true;
      renderer.render(scene, camera);
    };
    requestAnimationFrame(tick);

    return () => {
      s.running = false;
      cancelAnimationFrame(s.raf);
      ro.disconnect();
      video.pause();
      video.src = "";
      texture.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [src, strength]);

  // ── Play / pause ───────────────────────────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current;
    const s     = stateRef.current;
    if (!video) return;

    if (active) {
      video.play().catch(() => {});
    } else {
      video.pause();
      // Reset mouse smoothly back to 0
      if (s.uniforms) {
        s.target.x = 0;
        s.target.y = 0;
      }
    }
  }, [active]);

  // ── Mouse tracking ────────────────────────────────────────────────────────
  const onMouseMove = useCallback((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    stateRef.current.target = {
      x:  ((e.clientX - rect.left)  / rect.width  - 0.5) * 2,
      y: -((e.clientY - rect.top)   / rect.height - 0.5) * 2,
    };
  }, []);

  const onMouseLeave = useCallback(() => {
    stateRef.current.target = { x: 0, y: 0 };
  }, []);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ width: "100%", height: "100%", ...style }}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
    >
      <canvas
        ref={canvasRef}
        style={{ width: "100%", height: "100%", display: "block" }}
      />
    </div>
  );
}
