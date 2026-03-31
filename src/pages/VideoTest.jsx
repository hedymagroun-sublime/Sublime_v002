import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const VIDEO_SRC = "/videos/showreel.mp4";

const VERT = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */`
  uniform sampler2D uVideo;
  uniform vec2      uMouse;
  uniform float     uStrength;
  uniform float     uTime;
  varying vec2      vUv;

  // Soft box-blur on the depthmap (bottom half of texture)
  float sampleDepth(vec2 uv) {
    vec2 base = vec2(uv.x, uv.y * 0.5);
    float b   = 0.007;
    float d   = 0.0;
    d += texture2D(uVideo, base).r;
    d += texture2D(uVideo, base + vec2( b,  0.0)).r;
    d += texture2D(uVideo, base + vec2(-b,  0.0)).r;
    d += texture2D(uVideo, base + vec2( 0.0,  b)).r;
    d += texture2D(uVideo, base + vec2( 0.0, -b)).r;
    d += texture2D(uVideo, base + vec2( b,  b) * 0.7).r;
    d += texture2D(uVideo, base + vec2(-b,  b) * 0.7).r;
    d += texture2D(uVideo, base + vec2( b, -b) * 0.7).r;
    d += texture2D(uVideo, base + vec2(-b, -b) * 0.7).r;
    return 1.0 - (d / 9.0);
  }

  void main() {
    vec2  uv    = vUv;
    float depth = sampleDepth(uv);
    vec2  idle  = vec2(sin(uTime*0.35)*0.0018, cos(uTime*0.28)*0.0013) * depth;
    vec2  offset = uMouse * depth * uStrength + idle;
    // Top half = colour
    vec2 colorUv = vec2(uv.x + offset.x, uv.y * 0.5 + 0.5 + offset.y);
    colorUv = clamp(colorUv, vec2(0.0, 0.5), vec2(1.0, 1.0));
    gl_FragColor = vec4(texture2D(uVideo, colorUv).rgb, 1.0);
  }
`;

export default function VideoTest() {
  const canvasRef = useRef(null);
  const [status, setStatus]   = useState("chargement…");
  const [muted,  setMuted]    = useState(true);
  const vidRef  = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;

    // ── Video element ──────────────────────────────────────────────────────
    const vid = document.createElement("video");
    vid.src        = VIDEO_SRC;
    vid.muted      = true;
    vid.loop       = true;
    vid.playsInline = true;
    vid.setAttribute("playsinline", "");
    vid.setAttribute("webkit-playsinline", "");
    vid.setAttribute("autoplay", "");   // ← HTML autoplay attribute
    vid.preload    = "auto";
    // NO crossOrigin — local Vite server has no CORS headers

    // Keep it in the DOM so browsers (Safari, Firefox) allow play()
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;top:-2px;left:-2px;";
    wrap.appendChild(vid);
    document.body.appendChild(wrap);
    vidRef.current = vid;

    // ── Three.js ───────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    const scene  = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 10);
    camera.position.z = 1;

    const tex = new THREE.Texture(vid);
    tex.minFilter      = THREE.LinearFilter;
    tex.magFilter      = THREE.LinearFilter;
    tex.colorSpace     = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;

    const uniforms = {
      uVideo:    { value: tex },
      uMouse:    { value: new THREE.Vector2(0, 0) },
      uStrength: { value: 0.042 },
      uTime:     { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat));

    const resize = () => renderer.setSize(window.innerWidth, window.innerHeight, false);
    window.addEventListener("resize", resize);

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e) => {
      mouse.tx =  (e.clientX / window.innerWidth  - 0.5) * 2;
      mouse.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMove);

    // ── Render loop ────────────────────────────────────────────────────────
    let raf;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      mouse.x += (mouse.tx - mouse.x) * 0.07;
      mouse.y += (mouse.ty - mouse.y) * 0.07;
      uniforms.uMouse.value.set(mouse.x, mouse.y);
      uniforms.uTime.value = now * 0.001;
      // Only upload texture when video has a real frame — avoids texImage2D: no video
      if (vid.readyState >= 2) tex.needsUpdate = true;
      renderer.render(scene, camera);
    };
    requestAnimationFrame(tick);

    // ── Play logic ─────────────────────────────────────────────────────────
    const tryPlay = () => {
      const p = vid.play();
      if (p !== undefined) {
        p.then(() => setStatus("▶ lecture en cours"))
         .catch((err) => setStatus("✗ play() bloqué : " + err.message));
      }
    };

    vid.addEventListener("canplay",   () => { setStatus("canplay → play()"); tryPlay(); }, { once: true });
    vid.addEventListener("playing",   () => setStatus("▶ playing"));
    vid.addEventListener("waiting",   () => setStatus("⏳ buffering…"));
    vid.addEventListener("loadstart", () => setStatus("loadstart…"));
    vid.addEventListener("loadeddata",() => setStatus("loadeddata"));
    vid.addEventListener("error",     () => setStatus("✗ erreur : " + vid.error?.message));

    vid.addEventListener("stalled", () => {
      setStatus("⚠ stalled → récupération…");
      setTimeout(() => { if (vid.paused) vid.play().catch(() => {}); }, 400);
    });

    vid.load();   // explicit load kick

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      vid.pause(); vid.src = "";
      tex.dispose(); mat.dispose(); renderer.dispose();
      document.body.removeChild(wrap);
    };
  }, []);

  const toggleMute = () => {
    const vid = vidRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setMuted(vid.muted);
    // If the video got blocked before, try playing again on user click
    if (!vid.paused === false) vid.play().catch(() => {});
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000" }}>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />

      {/* Status overlay */}
      <div style={{
        position: "fixed", top: 16, left: 16,
        background: "rgba(0,0,0,0.75)", color: "#fff",
        fontFamily: "monospace", fontSize: 13,
        padding: "10px 16px", borderRadius: 4,
        display: "flex", flexDirection: "column", gap: 8,
        pointerEvents: "none",
      }}>
        <span>video test — showreel.mp4</span>
        <span>état : <b>{status}</b></span>
        <span style={{ opacity: 0.5 }}>déplace la souris pour l'effet depthmap</span>
      </div>

      {/* Mute toggle */}
      <button
        onClick={toggleMute}
        style={{
          position: "fixed", top: 16, right: 16,
          background: "rgba(0,0,0,0.75)", color: "#fff",
          border: "1px solid rgba(255,255,255,0.3)",
          fontFamily: "monospace", fontSize: 13,
          padding: "10px 20px", borderRadius: 4,
          cursor: "pointer",
        }}
      >
        {muted ? "🔇 son désactivé — cliquer pour activer" : "🔊 son activé"}
      </button>
    </div>
  );
}
