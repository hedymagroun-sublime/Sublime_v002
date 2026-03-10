import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "./FullscreenDepthExperience.css";

// ─── Config ────────────────────────────────────────────────────────────────
const HOLD_DURATION  = 1000;   // 1 s to reach transition threshold
const TRANSITION_MS  = 1100;   // crossfade duration
const WHEEL_SCALE    = 0.0016;
const BASE_STRENGTH  = 0.042;
const DRAIN_SPEED    = 0.022;  // hold drain per frame when released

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
    float depth = texture2D(tex, vec2(uv.x, uv.y * 0.5)).r;

    // Idle breathing — near objects only
    vec2 idle = vec2(
      sin(uTime * 0.35) * 0.0018,
      cos(uTime * 0.28) * 0.0013
    ) * depth;

    // Parallax: amplified by hold
    float amp    = uStrength * (1.0 + hold * 5.0);
    vec2  offset = mouse * depth * amp + idle;

    // Barrel distortion grows with hold
    vec2  c    = uv - 0.5;
    float k    = hold * 1.15;
    vec2  dist = 0.5 + c * (1.0 + k * dot(c, c));

    vec2 colorUv = vec2(dist.x + offset.x, dist.y * 0.5 + 0.5 + offset.y);

    // Radial chromatic aberration
    float chroma    = depth * hold * 0.032;
    vec2  chromaDir = (uv - 0.5) * chroma;

    vec2 rUv = clamp(colorUv + chromaDir,      vec2(0.0, 0.5), vec2(1.0, 1.0));
    vec2 gUv = clamp(colorUv,                  vec2(0.0, 0.5), vec2(1.0, 1.0));
    vec2 bUv = clamp(colorUv - chromaDir,      vec2(0.0, 0.5), vec2(1.0, 1.0));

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

    // Depth-wipe: near objects cross first
    float depthA = texture2D(uVideoA, vec2(vUv.x, vUv.y * 0.5)).r;
    float wipe   = mix(-0.65, 1.65, uTransition);
    float t      = smoothstep(wipe - 0.38, wipe + 0.38, depthA);

    vec4 colB  = sampleVid(uVideoB, vUv, uMouse, 0.0);
    vec4 color = mix(colA, colB, t);

    // Flash at peak
    float flash = smoothstep(0.3, 0.5, uTransition) * smoothstep(0.7, 0.5, uTransition) * 0.14;
    color.rgb  += flash;

    // Vignette
    vec2  vig  = (vUv - 0.5) * 2.0;
    float vign = 1.0 - smoothstep(0.55, 1.55, dot(vig, vig));
    color.rgb *= mix(vign, 1.0, 0.28);

    gl_FragColor = color;
  }
`;

// ─── Component ─────────────────────────────────────────────────────────────
export default function FullscreenDepthExperience({
  experiences,
  locked = false,       // when true: mouse parallax works, hold/scroll disabled
  onIndexChange,
}) {
  const canvasRef      = useRef(null);
  const experiencesRef = useRef(experiences);
  const lockedRef      = useRef(locked);
  const [uiIdx, setUiIdx] = useState(0);

  useEffect(() => { experiencesRef.current = experiences; }, [experiences]);
  useEffect(() => { lockedRef.current = locked; }, [locked]);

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

  const triggerRef = useRef(null);

  // ── Three.js init ──────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !experiences.length) return;
    const s = S.current;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    s.renderer = renderer;

    const scene  = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 10);
    camera.position.z = 1;

    const makeVideo = (src) => {
      const v = document.createElement("video");
      v.src = src; v.muted = true; v.loop = true;
      v.playsInline = true; v.crossOrigin = "anonymous";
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
    const vidA = makeVideo(exps[0].videoSrc);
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
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat));

    const resize = () => renderer.setSize(window.innerWidth, window.innerHeight, false);
    resize();
    window.addEventListener("resize", resize);

    // triggerTransition — also called from event handlers via triggerRef
    const triggerTransition = (dir) => {
      if (s.trans.active || lockedRef.current) return;
      const exps = experiencesRef.current;
      const next = ((s.currentIdx + dir) + exps.length) % exps.length;
      s.nextIdx = next;
      s.vidB.src = exps[next].videoSrc;
      s.vidB.load();
      s.vidB.currentTime = 0;
      s.vidB.play().catch(() => {});
      s.trans = { active: true, progress: 0, startTime: performance.now(), direction: dir, uiDone: false };
    };
    triggerRef.current = triggerTransition;

    // ── Render loop ──────────────────────────────────────────────────────────
    s.running = true;
    const tick = (now) => {
      if (!s.running) return;
      s.raf = requestAnimationFrame(tick);
      const u = s.uniforms;
      const h = s.hold;
      const tr = s.trans;
      const m  = s.mouse;

      // Smooth mouse
      m.x += (m.tx - m.x) * 0.07;
      m.y += (m.ty - m.y) * 0.07;
      u.uMouse.value.set(m.x, m.y);

      // Hold mechanic (skipped if locked)
      if (!lockedRef.current) {
        if (h.active && !tr.active) {
          h.progress = Math.min((now - h.startTime) / HOLD_DURATION, 1.0);
          if (h.progress >= 1.0) {
            h.active = false; h.progress = 0;
            triggerTransition(h.direction);
          }
        } else if (!h.active && !tr.active) {
          // Drain — video keeps playing (we never pause vidA)
          h.progress = Math.max(h.progress - DRAIN_SPEED, 0);
        }
      }
      u.uHold.value = h.progress;

      // Transition
      if (tr.active) {
        tr.progress = Math.min((now - tr.startTime) / TRANSITION_MS, 1.0);
        u.uTransition.value = tr.progress;

        if (!tr.uiDone && tr.progress >= 0.5) {
          tr.uiDone = true;
          setUiIdx(s.nextIdx);
          onIndexChange?.(s.nextIdx);
        }

        if (tr.progress >= 1.0) {
          // Swap so vidA = current
          [s.vidA, s.vidB] = [s.vidB, s.vidA];
          [s.texA, s.texB] = [s.texB, s.texA];
          u.uVideoA.value = s.texA;
          u.uVideoB.value = s.texB;
          s.currentIdx = s.nextIdx;

          // Preload next-next
          const nn = ((s.currentIdx + tr.direction) + experiencesRef.current.length) % experiencesRef.current.length;
          s.vidB.src = experiencesRef.current[nn].videoSrc;
          s.vidB.load();
          s.nextIdx = nn;

          tr.active = false; tr.progress = 0;
          u.uTransition.value = 0;
          h.progress = 0;
        }
      }

      u.uTime.value = now * 0.001;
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

  // ── Event handlers — attached to WINDOW so they work through overlays ──────
  useEffect(() => {
    const s = S.current;

    // Mouse tracking always active (parallax works even when locked)
    const onMouseMove = (e) => {
      s.mouse.tx =  (e.clientX / window.innerWidth  - 0.5) * 2;
      s.mouse.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
    };

    const onMouseDown = (e) => {
      if (e.button !== 0 || lockedRef.current) return;
      s.hold.active    = true;
      s.hold.direction = 1;
      s.hold.startTime = performance.now() - s.hold.progress * HOLD_DURATION;
    };
    const onMouseUp = () => { s.hold.active = false; };

    const onWheel = (e) => {
      e.preventDefault();
      if (lockedRef.current || s.trans.active) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      s.hold.direction = dir;
      s.hold.progress  = Math.min(s.hold.progress + Math.abs(e.deltaY) * WHEEL_SCALE, 1.0);
      if (s.hold.progress >= 1.0) {
        s.hold.active = false; s.hold.progress = 0;
        triggerRef.current?.(dir);
      }
    };

    let touchOrigin = null;
    const onTouchStart = (e) => {
      if (lockedRef.current) return;
      touchOrigin = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      s.hold.active    = true;
      s.hold.direction = 1;
      s.hold.startTime = performance.now() - s.hold.progress * HOLD_DURATION;
    };
    const onTouchMove = (e) => {
      e.preventDefault();
      s.mouse.tx =  (e.touches[0].clientX / window.innerWidth  - 0.5) * 2;
      s.mouse.ty = -(e.touches[0].clientY / window.innerHeight - 0.5) * 2;
      if (touchOrigin && !lockedRef.current) {
        s.hold.direction = (touchOrigin.y - e.touches[0].clientY) > 0 ? 1 : -1;
      }
    };
    const onTouchEnd = () => { s.hold.active = false; touchOrigin = null; };

    window.addEventListener("mousemove",  onMouseMove);
    window.addEventListener("mousedown",  onMouseDown);
    window.addEventListener("mouseup",    onMouseUp);
    window.addEventListener("wheel",      onWheel,      { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove",  onTouchMove,  { passive: false });
    window.addEventListener("touchend",   onTouchEnd);

    return () => {
      window.removeEventListener("mousemove",  onMouseMove);
      window.removeEventListener("mousedown",  onMouseDown);
      window.removeEventListener("mouseup",    onMouseUp);
      window.removeEventListener("wheel",      onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove",  onTouchMove);
      window.removeEventListener("touchend",   onTouchEnd);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const exp = experiences[uiIdx];

  return (
    <div className="depth-xp">
      <canvas ref={canvasRef} className="depth-canvas" />

      {/* Text overlay — hidden while locked (intro visible) */}
      {!locked && (
        <>
          <div className="xp-text">
            <span className="xp-index">{exp.index}</span>
            <div className="xp-titles">
              <p className="xp-subtitle">{exp.subtitle}</p>
              <h2 className="xp-title">{exp.title}</h2>
              <p className="xp-desc">{exp.desc}</p>
            </div>
          </div>

          <div className="xp-dots">
            {experiences.map((_, i) => (
              <button
                key={i}
                className={`xp-dot ${i === uiIdx ? "active" : ""}`}
                onClick={() => {
                  if (i !== uiIdx && !S.current.trans.active) {
                    triggerRef.current?.(i > uiIdx ? 1 : -1);
                  }
                }}
                aria-label={`Expérience ${i + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
