import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import "./FullscreenDepthExperience.css";

// ─── Config ────────────────────────────────────────────────────────────────
const HOLD_DURATION   = 1600;   // ms to fill hold → trigger transition
const TRANSITION_MS   = 1100;   // ms for depth-wipe crossfade
const WHEEL_SCALE     = 0.0014; // wheel delta → hold progress rate
const BASE_STRENGTH   = 0.042;

// ─── Shaders ───────────────────────────────────────────────────────────────
const VERT = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */`
  uniform sampler2D uVideoA;
  uniform sampler2D uVideoB;
  uniform vec2      uMouse;
  uniform float     uStrength;
  uniform float     uHold;
  uniform float     uTransition;
  uniform float     uTime;
  varying vec2      vUv;

  vec4 sampleVid(sampler2D tex, vec2 uv, vec2 mouse, float hold) {
    // Depth from bottom half of the split video
    float depth = texture2D(tex, vec2(uv.x, uv.y * 0.5)).r;

    // Idle breathing (near objects sway gently)
    vec2 idle = vec2(
      sin(uTime * 0.35) * 0.0018,
      cos(uTime * 0.28) * 0.0013
    ) * depth;

    // Parallax: near objects (bright depth) shift more
    float amp = uStrength * (1.0 + hold * 5.0);
    vec2 offset = mouse * depth * amp + idle;

    // Barrel / fisheye distortion, grows with hold
    vec2  c    = uv - 0.5;
    float k    = hold * 1.15;
    vec2  dist = 0.5 + c * (1.0 + k * dot(c, c));

    // Color UV is the top half of the video
    vec2 colorUv = vec2(dist.x + offset.x, dist.y * 0.5 + 0.5 + offset.y);

    // Radial chromatic aberration, scales with hold
    float chroma   = depth * hold * 0.032;
    vec2  chromaDir = (uv - 0.5) * chroma;

    vec2 rUv = clamp(colorUv + chromaDir,      vec2(0.0, 0.5), vec2(1.0, 1.0));
    vec2 gUv = clamp(colorUv,                  vec2(0.0, 0.5), vec2(1.0, 1.0));
    vec2 bUv = clamp(colorUv - chromaDir,      vec2(0.0, 0.5), vec2(1.0, 1.0));

    // Depth-based micro-darkening of far plane
    float fog = mix(0.80, 1.0, depth);

    return vec4(
      texture2D(tex, rUv).r * fog,
      texture2D(tex, gUv).g * fog,
      texture2D(tex, bUv).b * fog,
      1.0
    );
  }

  void main() {
    vec4 colA = sampleVid(uVideoA, vUv, uMouse, uHold);

    // Depth-wipe transition: near objects cross first
    float depthA  = texture2D(uVideoA, vec2(vUv.x, vUv.y * 0.5)).r;
    float wipe    = mix(-0.65, 1.65, uTransition);
    float t       = smoothstep(wipe - 0.38, wipe + 0.38, depthA);

    vec4  colB  = sampleVid(uVideoB, vUv, uMouse, 0.0);
    vec4  color = mix(colA, colB, t);

    // White flash at peak distortion moment
    float flash = smoothstep(0.3, 0.5, uTransition) * smoothstep(0.7, 0.5, uTransition) * 0.14;
    color.rgb  += flash;

    // Vignette
    vec2  vig      = (vUv - 0.5) * 2.0;
    float vignette = 1.0 - smoothstep(0.55, 1.55, dot(vig, vig));
    color.rgb     *= mix(vignette, 1.0, 0.28);

    gl_FragColor = color;
  }
`;

// ─── Component ─────────────────────────────────────────────────────────────
export default function FullscreenDepthExperience({
  experiences,
  onIndexChange,
}) {
  const canvasRef      = useRef(null);
  const containerRef   = useRef(null);
  const experiencesRef = useRef(experiences);
  const [uiIdx, setUiIdx]       = useState(0);
  const [hintVisible, setHintVisible] = useState(true);

  useEffect(() => { experiencesRef.current = experiences; }, [experiences]);

  // All mutable render-loop state in a single ref
  const S = useRef({
    renderer: null, uniforms: null,
    texA: null, texB: null,
    vidA: null, vidB: null,
    raf: null, running: false,
    mouse:  { x: 0, y: 0, tx: 0, ty: 0 },
    hold:   { progress: 0, active: false, startTime: 0, direction: 1 },
    trans:  { active: false, progress: 0, startTime: 0, direction: 1, uiDone: false },
    currentIdx: 0,
    nextIdx: 1,
  });

  // Exposed so event handlers (defined in second useEffect) can call it
  const triggerRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !experiences.length) return;
    const s = S.current;

    // ── Renderer ──────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    s.renderer = renderer;

    const scene  = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 10);
    camera.position.z = 1;

    // ── Video helper ──────────────────────────────────────────────────────
    const makeVideo = (src, autoplay = false) => {
      const v = document.createElement("video");
      v.src = src;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.crossOrigin = "anonymous";
      if (autoplay) v.autoplay = true;
      return v;
    };

    const makeTex = (vid) => {
      const t = new THREE.VideoTexture(vid);
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };

    const exps = experiencesRef.current;
    const vidA = makeVideo(exps[0].videoSrc, true);
    const vidB = makeVideo(exps[Math.min(1, exps.length - 1)].videoSrc);
    vidA.play().catch(() => {});
    vidB.load();

    s.vidA = vidA; s.vidB = vidB;
    s.texA = makeTex(vidA);
    s.texB = makeTex(vidB);

    const uniforms = {
      uVideoA:     { value: s.texA },
      uVideoB:     { value: s.texB },
      uMouse:      { value: new THREE.Vector2(0, 0) },
      uStrength:   { value: BASE_STRENGTH },
      uHold:       { value: 0 },
      uTransition: { value: 0 },
      uTime:       { value: 0 },
    };
    s.uniforms = uniforms;

    const mat  = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    scene.add(mesh);

    // ── Resize ────────────────────────────────────────────────────────────
    const resize = () => renderer.setSize(window.innerWidth, window.innerHeight, false);
    resize();
    window.addEventListener("resize", resize);

    // ── Trigger transition (accessible to event handlers via ref) ─────────
    const triggerTransition = (dir) => {
      if (s.trans.active) return;
      const exps = experiencesRef.current;
      const n    = exps.length;
      const next = ((s.currentIdx + dir) + n) % n;
      s.nextIdx  = next;

      s.vidB.src = exps[next].videoSrc;
      s.vidB.load();
      s.vidB.currentTime = 0;
      s.vidB.play().catch(() => {});

      s.trans.active    = true;
      s.trans.progress  = 0;
      s.trans.startTime = performance.now();
      s.trans.direction = dir;
      s.trans.uiDone    = false;

      setHintVisible(false); // hide "hold" hint after first interaction
    };
    triggerRef.current = triggerTransition;

    // ── Animation tick ────────────────────────────────────────────────────
    s.running = true;
    const tick = (now) => {
      if (!s.running) return;
      s.raf = requestAnimationFrame(tick);

      const u = s.uniforms;
      const h = s.hold;
      const tr = s.trans;
      const m  = s.mouse;

      // Smooth mouse lerp
      m.x += (m.tx - m.x) * 0.07;
      m.y += (m.ty - m.y) * 0.07;
      u.uMouse.value.set(m.x, m.y);

      // Hold: fill progress while button is down
      if (h.active && !tr.active) {
        h.progress = Math.min((now - h.startTime) / HOLD_DURATION, 1.0);
        if (h.progress >= 1.0) {
          h.active   = false;
          h.progress = 0;
          triggerTransition(h.direction);
        }
      } else if (!h.active && !tr.active) {
        // Drain back to zero when released
        h.progress = Math.max(h.progress - 0.025, 0);
      }
      u.uHold.value = h.progress;

      // Transition
      if (tr.active) {
        tr.progress = Math.min((now - tr.startTime) / TRANSITION_MS, 1.0);
        u.uTransition.value = tr.progress;

        // Update UI text at midpoint (most abstract moment)
        if (!tr.uiDone && tr.progress >= 0.5) {
          tr.uiDone = true;
          setUiIdx(s.nextIdx);
          onIndexChange?.(s.nextIdx);
        }

        if (tr.progress >= 1.0) {
          // Swap A ↔ B so vidA/texA always = current
          const tmpV = s.vidA; s.vidA = s.vidB; s.vidB = tmpV;
          const tmpT = s.texA; s.texA = s.texB; s.texB = tmpT;
          u.uVideoA.value = s.texA;
          u.uVideoB.value = s.texB;
          s.currentIdx = s.nextIdx;

          // Pre-load next-next
          const exps    = experiencesRef.current;
          const nextNext = ((s.currentIdx + tr.direction) + exps.length) % exps.length;
          s.vidB.src    = exps[nextNext].videoSrc;
          s.vidB.load();
          s.nextIdx     = nextNext;

          tr.active   = false;
          tr.progress = 0;
          u.uTransition.value = 0;
          h.progress  = 0;
        }
      }

      u.uTime.value   = now * 0.001;
      s.texA.needsUpdate = true;
      s.texB.needsUpdate = true;
      renderer.render(scene, camera);
    };
    requestAnimationFrame(tick);

    return () => {
      s.running = false;
      cancelAnimationFrame(s.raf);
      window.removeEventListener("resize", resize);
      vidA.pause(); vidA.src = "";
      vidB.pause(); vidB.src = "";
      s.texA.dispose(); s.texB.dispose();
      mat.dispose(); renderer.dispose();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Event handlers ────────────────────────────────────────────────────────
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const s = S.current;

    const onMouseMove = (e) => {
      s.mouse.tx =  (e.clientX / window.innerWidth  - 0.5) * 2;
      s.mouse.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
    };

    const onMouseDown = (e) => {
      if (e.button !== 0) return;
      s.hold.active    = true;
      s.hold.direction = 1;
      // Resume from current progress (so partial holds are smooth)
      s.hold.startTime = performance.now() - s.hold.progress * HOLD_DURATION;
    };

    const onMouseUp = () => { s.hold.active = false; };

    const onWheel = (e) => {
      e.preventDefault();
      if (s.trans.active) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      s.hold.direction = dir;
      s.hold.progress  = Math.min(s.hold.progress + Math.abs(e.deltaY) * WHEEL_SCALE, 1.0);
      if (s.hold.progress >= 1.0) {
        s.hold.active   = false;
        s.hold.progress = 0;
        triggerRef.current?.(dir);
      }
    };

    // Touch
    let touchOrigin = null;
    const onTouchStart = (e) => {
      touchOrigin = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      s.hold.active    = true;
      s.hold.direction = 1;
      s.hold.startTime = performance.now() - s.hold.progress * HOLD_DURATION;
    };
    const onTouchMove = (e) => {
      e.preventDefault();
      s.mouse.tx =  (e.touches[0].clientX / window.innerWidth  - 0.5) * 2;
      s.mouse.ty = -(e.touches[0].clientY / window.innerHeight - 0.5) * 2;
      if (touchOrigin) {
        const dy = touchOrigin.y - e.touches[0].clientY;
        s.hold.direction = dy > 0 ? 1 : -1;
      }
    };
    const onTouchEnd = () => { s.hold.active = false; touchOrigin = null; };

    el.addEventListener("mousemove",  onMouseMove);
    el.addEventListener("mousedown",  onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    el.addEventListener("wheel",      onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove",  onTouchMove,  { passive: false });
    el.addEventListener("touchend",   onTouchEnd);

    return () => {
      el.removeEventListener("mousemove",  onMouseMove);
      el.removeEventListener("mousedown",  onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      el.removeEventListener("wheel",      onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove",  onTouchMove);
      el.removeEventListener("touchend",   onTouchEnd);
    };
  }, []);

  const exp = experiences[uiIdx];

  return (
    <div ref={containerRef} className="depth-xp">
      <canvas ref={canvasRef} className="depth-canvas" />

      {/* Text overlay — top left */}
      <div className="xp-text">
        <span className="xp-index">{exp.index}</span>
        <div className="xp-titles">
          <p className="xp-subtitle">{exp.subtitle}</p>
          <h2 className="xp-title">{exp.title}</h2>
          <p className="xp-desc">{exp.desc}</p>
        </div>
      </div>

      {/* Hold hint */}
      {hintVisible && (
        <div className="xp-hint">
          <div className="hint-line" />
          <span>Maintenir pour explorer</span>
        </div>
      )}

      {/* Experience index dots — bottom center */}
      <div className="xp-dots">
        {experiences.map((_, i) => (
          <button
            key={i}
            className={`xp-dot ${i === uiIdx ? "active" : ""}`}
            onClick={() => {
              if (i !== uiIdx && !S.current.trans.active) {
                const dir = i > uiIdx ? 1 : -1;
                S.current.nextIdx = i;
                S.current.hold.direction = dir;
                triggerRef.current?.(dir);
              }
            }}
            aria-label={`Expérience ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
