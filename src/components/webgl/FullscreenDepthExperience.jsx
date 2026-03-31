import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "./FullscreenDepthExperience.css";

// ─── Config ────────────────────────────────────────────────────────────────
const HOLD_DURATION  = 1000;
const TRANSITION_MS  = 900;
const WHEEL_SCALE    = 0.0016;
const BASE_STRENGTH  = 0.026;
const DRAIN_SPEED    = 0.022;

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
  uniform float     uVideoAspect;     // color frame aspect = videoW / (videoH * 0.5)
  uniform float     uViewportAspect;  // window.innerWidth / window.innerHeight
  varying vec2      vUv;

  // object-fit:cover mapping — screen UV → video UV, centered crop
  vec2 coverUv(vec2 uv) {
    float va = uVideoAspect;
    float sa = uViewportAspect;
    // how much of the video is visible on each axis
    float fx = (sa < va) ? sa / va : 1.0;
    float fy = (sa < va) ? 1.0 : va / sa;
    return vec2(0.5 + (uv.x - 0.5) * fx,
                0.5 + (uv.y - 0.5) * fy);
  }

  float blurDepth(sampler2D tex, vec2 screenUv) {
    vec2  cov  = coverUv(screenUv);
    vec2  base = vec2(cov.x, cov.y * 0.5);
    float b    = 0.007;
    float d    = 0.0;
    d += texture2D(tex, base).r;
    d += texture2D(tex, base + vec2( b,  0.0)).r;
    d += texture2D(tex, base + vec2(-b,  0.0)).r;
    d += texture2D(tex, base + vec2( 0.0,  b)).r;
    d += texture2D(tex, base + vec2( 0.0, -b)).r;
    d += texture2D(tex, base + vec2( b,  b) * 0.7).r;
    d += texture2D(tex, base + vec2(-b,  b) * 0.7).r;
    d += texture2D(tex, base + vec2( b, -b) * 0.7).r;
    d += texture2D(tex, base + vec2(-b, -b) * 0.7).r;
    return 1.0 - (d / 9.0);
  }

  // Symmetric bell — peaks at 1.0 at mid-transition
  float midPeak() { return sin(uTransition * 3.14159); }
  // Asymmetric: rises fast (easeIn²), falls slow — gives a hard hit then release
  float rushPeak() {
    float t = uTransition;
    float rise = t * t * 4.0;                         // fast quadratic rise 0→1
    float fall = (1.0 - (t - 0.5) * 2.0);             // linear fall 1→0
    return clamp(t < 0.5 ? rise : fall, 0.0, 1.0);
  }

  vec4 sampleVid(sampler2D tex, vec2 screenUv, vec2 mouse, float hold, float peak) {
    float depth = blurDepth(tex, screenUv);

    vec2 idle = vec2(sin(uTime*0.35)*0.0011, cos(uTime*0.28)*0.0008) * depth;
    float amp = uStrength * (1.0 + hold * 4.5);
    vec2 offset = mouse * depth * amp + idle;

    // Barrel + zoom applied in screen space first
    float k = hold * 0.9 + peak * 5.0;
    vec2 c = screenUv - 0.5;
    vec2 distorted = 0.5 + c * (1.0 + k * dot(c, c));
    float zoom = 1.0 + peak * 1.1;
    vec2 zoomed = (distorted - 0.5) / zoom + 0.5;

    // Then apply cover transform — edges clamp-extend (pixel stretch, no black bars)
    vec2 covUv   = coverUv(zoomed);
    vec2 colorUv = vec2(covUv.x + offset.x, covUv.y * 0.5 + 0.5 + offset.y);

    float chroma    = depth * (hold * 0.020 + peak * 0.075);
    vec2  chromaDir = normalize(screenUv - 0.5 + 0.001) * chroma;
    vec2 rUv = clamp(colorUv + chromaDir, vec2(0.0,0.5), vec2(1.0,1.0));
    vec2 gUv = clamp(colorUv,             vec2(0.0,0.5), vec2(1.0,1.0));
    vec2 bUv = clamp(colorUv - chromaDir, vec2(0.0,0.5), vec2(1.0,1.0));

    float fog = mix(0.82, 1.0, depth);
    return vec4(
      texture2D(tex, rUv).r * fog,
      texture2D(tex, gUv).g * fog,
      texture2D(tex, bUv).b * fog, 1.0
    );
  }

  void main() {
    float peak = rushPeak();
    vec4 colA  = sampleVid(uVideoA, vUv, uMouse, uHold, peak);

    float depthA = blurDepth(uVideoA, vUv);
    float wipe   = mix(1.65, -0.65, uTransition);
    float t      = smoothstep(wipe - 0.38, wipe + 0.38, depthA);

    // colB arrives small (zoomed out) and scales up to fill — "comes into place"
    float arrivalScale = mix(1.9, 1.0, uTransition);
    vec2  screenUvB   = (vUv - 0.5) * arrivalScale + 0.5;
    vec4 colB  = sampleVid(uVideoB, screenUvB, uMouse, 0.0, peak * 0.4);
    vec4 color = mix(colA, colB, t);

    color.rgb += peak * 0.22;
    vec2  vig  = (vUv - 0.5) * 2.0;
    float vign = 1.0 - smoothstep(0.55, 1.55, dot(vig, vig));
    color.rgb *= mix(vign, 1.0, 0.28);
    gl_FragColor = color;
  }
`;

// VideoTexture subclass: guards the needsUpdate setter so Three.js never
// calls texImage2D when the video has no frame (readyState < 2).
// requestVideoFrameCallback in Chrome sets needsUpdate directly — this
// intercepts that call before version is incremented.
class SafeVideoTexture extends THREE.VideoTexture {
  set needsUpdate(value) {
    if (value === true && this.image.readyState >= 2) {
      super.needsUpdate = value;
    }
  }
}

// ─── Component ─────────────────────────────────────────────────────────────
export default function FullscreenDepthExperience({
  experiences,
  locked       = false,
  audioEnabled = false,   // muted until first user interaction
  hubSrc       = null,    // if set, canvas starts with this video; Enter transitions to experiences[0]
  enterRef     = null,    // ref receives triggerEnter() for the Enter button
  onEntered    = null,    // called after Entry transition completes
  onIndexChange,
}) {
  const canvasRef      = useRef(null);
  const experiencesRef = useRef(experiences);
  const lockedRef      = useRef(locked);
  const audioRef       = useRef(audioEnabled);
  const onEnteredRef   = useRef(onEntered);
  const [uiIdx, setUiIdx] = useState(0);

  useEffect(() => { experiencesRef.current = experiences; }, [experiences]);
  useEffect(() => { lockedRef.current = locked; }, [locked]);
  useEffect(() => { onEnteredRef.current = onEntered; }, [onEntered]);

  // When audioEnabled flips true: unmute the current playing video
  useEffect(() => {
    audioRef.current = audioEnabled;
    const s = S.current;
    if (s.vidA) s.vidA.muted = !audioEnabled;
  }, [audioEnabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const S = useRef({
    renderer: null, uniforms: null,
    texA: null, texB: null,
    vidA: null, vidB: null,
    raf: null, running: false,
    vidBLoadedSrc: "",   // ← tracks what's in vidB to avoid needless reload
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

    // Hidden video container in the DOM — required for reliable playback
    // in all browsers (especially Safari and Firefox)
    const videoContainer = document.createElement("div");
    videoContainer.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;top:-1px;left:-1px;";
    document.body.appendChild(videoContainer);

    // Bare video element — no src, no autoplay attribute.
    // src assigned externally so the browser never auto-loads the buffer slot.
    const makeVideo = () => {
      const v = document.createElement("video");
      v.muted       = true;
      v.loop        = true;
      v.playsInline = true;
      v.preload     = "auto";
      v.setAttribute("playsinline", "");
      v.setAttribute("webkit-playsinline", "");
      // no crossOrigin — local Vite dev server has no CORS headers
      // no autoplay — play() called manually after explicit load()
      videoContainer.appendChild(v);
      v.addEventListener("stalled", () => {
        setTimeout(() => { if (v.paused) v.play().catch(() => {}); }, 400);
      });
      return v;
    };

    // SafeVideoTexture: VideoTexture with readyState guard on needsUpdate setter.
    // VideoTexture handles real video dimensions automatically — no hardcoding needed.
    const makeTex = (vid) => {
      const t = new SafeVideoTexture(vid);
      t.minFilter      = THREE.LinearFilter;
      t.magFilter      = THREE.LinearFilter;
      t.colorSpace     = THREE.SRGBColorSpace;
      t.generateMipmaps = false;
      return t;
    };

    const exps = experiencesRef.current;

    // vidA — load and play immediately (hub video during intro, or first experience)
    const vidA = makeVideo();
    vidA.src = hubSrc ?? exps[0].videoSrc;
    vidA.load();

    // vidB — pre-load first experience when in hub intro mode, else no src yet
    const vidB = makeVideo();
    if (hubSrc) {
      // Start loading experiences[0] while hub plays; user takes time to read intro
      vidA.addEventListener("playing", () => {
        setTimeout(() => {
          if (!s.vidBLoadedSrc) {
            vidB.src = exps[0].videoSrc;
            vidB.load();
            s.vidBLoadedSrc = exps[0].videoSrc;
          }
        }, 1500);
      }, { once: true });
    }

    const playWhenReady = (vid) => {
      if (vid.readyState >= 3) {
        vid.play().catch(() => {});
      } else {
        vid.addEventListener("canplay", () => vid.play().catch(() => {}), { once: true });
      }
    };
    playWhenReady(vidA);

    // Watchdog — if vidA currentTime stops advancing while playing, force-recover
    let lastTime = -1;
    let frozenMs = 0;
    const FREEZE_THRESHOLD = 1500;

    s.vidA = vidA;  s.vidB = vidB;
    s.texA = makeTex(vidA);
    s.texB = makeTex(vidB);
    s.vidBLoadedSrc = "";

    const uniforms = {
      uVideoA:     { value: s.texA },
      uVideoB:     { value: s.texB },
      uMouse:      { value: new THREE.Vector2(0, 0) },
      uStrength:   { value: BASE_STRENGTH },
      uHold:       { value: 0 },
      uTransition:     { value: 0 },
      uTime:           { value: 0 },
      uVideoAspect:    { value: 16 / 9 },   // updated on loadedmetadata
      uViewportAspect: { value: window.innerWidth / window.innerHeight },
    };
    s.uniforms = uniforms;

    // Read real video aspect once metadata is available (color half = W / (H/2))
    vidA.addEventListener("loadedmetadata", () => {
      if (vidA.videoWidth && vidA.videoHeight)
        uniforms.uVideoAspect.value = vidA.videoWidth / (vidA.videoHeight * 0.5);
    }, { once: true });

    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat));

    const resize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      uniforms.uViewportAspect.value = window.innerWidth / window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // ── Trigger transition ────────────────────────────────────────────────
    const triggerTransition = (dir) => {
      if (s.trans.active || lockedRef.current) return;
      const exps = experiencesRef.current;
      const next = ((s.currentIdx + dir) + exps.length) % exps.length;
      s.nextIdx = next;

      const targetSrc = exps[next].videoSrc;

      // Load vidB if not already loaded (fallback — normally loaded at 20% hold)
      if (s.vidBLoadedSrc !== targetSrc) {
        s.vidB.src = targetSrc;
        s.vidB.load();
        s.vidBLoadedSrc = targetSrc;
      }

      s.vidB.muted = true;
      s.vidB.currentTime = 0;
      playWhenReady(s.vidB);

      s.trans = {
        active: true, progress: 0,
        startTime: performance.now(),
        direction: dir, uiDone: false,
      };
    };
    triggerRef.current = triggerTransition;

    // ── Entry transition (hub → experiences[0]) — bypasses locked check ──────
    const triggerEnter = () => {
      const targetSrc = exps[0].videoSrc;
      if (s.vidBLoadedSrc !== targetSrc) {
        s.vidB.src = targetSrc;
        s.vidB.load();
        s.vidBLoadedSrc = targetSrc;
      }
      s.vidB.muted = true;
      s.vidB.currentTime = 0;
      playWhenReady(s.vidB);
      s.nextIdx = 0;
      s.trans = {
        active: true, progress: 0,
        startTime: performance.now(),
        direction: 1, uiDone: false, isEntry: true,
      };
    };
    if (enterRef) enterRef.current = triggerEnter;

    // ── Render loop ──────────────────────────────────────────────────────────
    s.running = true;
    const tick = (now) => {
      if (!s.running) return;
      s.raf = requestAnimationFrame(tick);
      const u  = s.uniforms;
      const h  = s.hold;
      const tr = s.trans;
      const m  = s.mouse;

      // Smooth mouse
      m.x += (m.tx - m.x) * 0.07;
      m.y += (m.ty - m.y) * 0.07;
      u.uMouse.value.set(m.x, m.y);

      // Hold (disabled when locked)
      if (!lockedRef.current) {
        if (h.active && !tr.active) {
          h.progress = Math.min((now - h.startTime) / HOLD_DURATION, 1.0);

          // Preload vidB early (at 20% hold) so it has time to buffer
          // before the actual transition fires at 100%.
          if (h.progress >= 0.2 && !s.trans.active) {
            const exps2 = experiencesRef.current;
            const nextSrc2 = exps2[((s.currentIdx + h.direction) + exps2.length) % exps2.length].videoSrc;
            if (s.vidBLoadedSrc !== nextSrc2) {
              s.vidB.src = nextSrc2;
              s.vidB.load();
              s.vidBLoadedSrc = nextSrc2;
            }
          }

          if (h.progress >= 1.0) {
            h.active = false; h.progress = 0;
            triggerTransition(h.direction);
          }
        } else if (!h.active && !tr.active) {
          // Drain — current video keeps playing uninterrupted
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
          const wasEntry = tr.isEntry;
          // ── Swap A ↔ B ───────────────────────────────────────────────────
          [s.vidA, s.vidB] = [s.vidB, s.vidA];
          [s.texA, s.texB] = [s.texB, s.texA];
          u.uVideoA.value  = s.texA;
          u.uVideoB.value  = s.texB;
          s.currentIdx     = s.nextIdx;

          // New vidA = former vidB (was playing during transition).
          // Ensure it keeps playing and has correct mute state.
          s.vidA.muted = !audioRef.current;
          s.vidA.play().catch(() => {});   // ← explicit play after swap

          // New vidB = former vidA — always muted in buffer
          s.vidB.muted = true;

          // Preload next-next (only if different from what's already in vidB)
          const exps = experiencesRef.current;
          const nn   = ((s.currentIdx + tr.direction) + exps.length) % exps.length;
          const nnSrc = exps[nn].videoSrc;
          if (s.vidBLoadedSrc !== nnSrc) {
            s.vidB.src = nnSrc;
            s.vidB.load();
            s.vidBLoadedSrc = nnSrc;
          }
          s.nextIdx = nn;

          tr.active = false; tr.progress = 0;
          u.uTransition.value = 0;
          h.progress = 0;

          // Fire onEntered after the entry transition (hub → first experience)
          if (wasEntry) onEnteredRef.current?.();
        }
      }

      u.uTime.value = now * 0.001;
      // needsUpdate driven by SafeVideoTexture's rVFC — no manual set needed.

      // Watchdog: detect frozen vidA and recover
      if (!s.vidA.paused && !s.trans.active) {
        const ct = s.vidA.currentTime;
        if (ct === lastTime) {
          frozenMs += (1000 / 60);
          if (frozenMs >= FREEZE_THRESHOLD) {
            frozenMs = 0;
            s.vidA.play().catch(() => {});
          }
        } else {
          lastTime = ct;
          frozenMs = 0;
        }
      }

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
      document.body.removeChild(videoContainer);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Events on window (work through intro overlay) ──────────────────────────
  useEffect(() => {
    const s = S.current;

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
      // Preload vidB on first wheel movement
      if (s.hold.progress > 0.05) {
        const expsW = experiencesRef.current;
        const nSrc  = expsW[((s.currentIdx + dir) + expsW.length) % expsW.length].videoSrc;
        if (s.vidBLoadedSrc !== nSrc) {
          s.vidB.src = nSrc; s.vidB.load(); s.vidBLoadedSrc = nSrc;
        }
      }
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
      if (touchOrigin && !lockedRef.current)
        s.hold.direction = (touchOrigin.y - e.touches[0].clientY) > 0 ? 1 : -1;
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
                  if (i !== uiIdx && !S.current.trans.active)
                    triggerRef.current?.(i > uiIdx ? 1 : -1);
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
