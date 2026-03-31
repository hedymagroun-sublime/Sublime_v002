import { useEffect, useRef } from "react";
import * as THREE from "three";
import "./DepthBg.css";

// ─── Shaders ───────────────────────────────────────────────────────────────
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
  uniform float     uVideoAspect;
  uniform float     uViewportAspect;
  varying vec2      vUv;

  vec2 coverUv(vec2 uv) {
    float va = uVideoAspect;
    float sa = uViewportAspect;
    float fx = (sa < va) ? sa / va : 1.0;
    float fy = (sa < va) ? 1.0 : va / sa;
    return vec2(0.5 + (uv.x - 0.5) * fx,
                0.5 + (uv.y - 0.5) * fy);
  }

  float blurDepth(vec2 screenUv) {
    vec2  cov  = coverUv(screenUv);
    vec2  base = vec2(cov.x, cov.y * 0.5);
    float b    = 0.007;
    float d    = 0.0;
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
    float depth = blurDepth(vUv);
    vec2 idle   = vec2(sin(uTime*0.35)*0.0011, cos(uTime*0.28)*0.0008) * depth;
    vec2 offset = uMouse * depth * uStrength + idle;

    vec2 covUv   = coverUv(vUv);
    vec2 colorUv = clamp(
      vec2(covUv.x + offset.x, covUv.y * 0.5 + 0.5 + offset.y),
      vec2(0.0, 0.5), vec2(1.0, 1.0)
    );

    float chroma    = depth * 0.012;
    vec2  chromaDir = normalize(vUv - 0.5 + 0.001) * chroma;
    vec2 rUv = clamp(colorUv + chromaDir, vec2(0.0,0.5), vec2(1.0,1.0));
    vec2 bUv = clamp(colorUv - chromaDir, vec2(0.0,0.5), vec2(1.0,1.0));

    float fog = mix(0.82, 1.0, depth);
    gl_FragColor = vec4(
      texture2D(uVideo, rUv).r * fog,
      texture2D(uVideo, colorUv).g * fog,
      texture2D(uVideo, bUv).b * fog, 1.0
    );
  }
`;

class SafeVideoTexture extends THREE.VideoTexture {
  set needsUpdate(value) {
    if (value === true && this.image.readyState >= 2) {
      super.needsUpdate = value;
    }
  }
}

export default function DepthBg({ src }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !src) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    const scene  = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 10);
    camera.position.z = 1;

    // Hidden container for reliable playback
    const container = document.createElement("div");
    container.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;top:-1px;left:-1px;";
    document.body.appendChild(container);

    const vid = document.createElement("video");
    vid.muted       = true;
    vid.loop        = true;
    vid.playsInline = true;
    vid.preload     = "auto";
    vid.setAttribute("playsinline", "");
    vid.setAttribute("webkit-playsinline", "");
    vid.src = src;
    container.appendChild(vid);

    vid.addEventListener("stalled", () => {
      setTimeout(() => { if (vid.paused) vid.play().catch(() => {}); }, 400);
    });

    const tex = new SafeVideoTexture(vid);
    tex.minFilter      = THREE.LinearFilter;
    tex.magFilter      = THREE.LinearFilter;
    tex.colorSpace     = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;

    const uniforms = {
      uVideo:          { value: tex },
      uMouse:          { value: new THREE.Vector2(0, 0) },
      uStrength:       { value: 0.026 },
      uTime:           { value: 0 },
      uVideoAspect:    { value: 16 / 9 },
      uViewportAspect: { value: window.innerWidth / window.innerHeight },
    };

    vid.addEventListener("loadedmetadata", () => {
      if (vid.videoWidth && vid.videoHeight)
        uniforms.uVideoAspect.value = vid.videoWidth / (vid.videoHeight * 0.5);
    }, { once: true });

    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat));

    const resize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      uniforms.uViewportAspect.value = window.innerWidth / window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // Mouse parallax
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e) => {
      mouse.tx =  (e.clientX / window.innerWidth  - 0.5) * 2;
      mouse.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMove);

    // Play when ready
    if (vid.readyState >= 3) {
      vid.play().catch(() => {});
    } else {
      vid.addEventListener("canplay", () => vid.play().catch(() => {}), { once: true });
    }
    vid.load();

    let running = true;
    let raf;
    const tick = (now) => {
      if (!running) return;
      raf = requestAnimationFrame(tick);
      mouse.x += (mouse.tx - mouse.x) * 0.07;
      mouse.y += (mouse.ty - mouse.y) * 0.07;
      uniforms.uMouse.value.set(mouse.x, mouse.y);
      uniforms.uTime.value = now * 0.001;
      renderer.render(scene, camera);
    };
    requestAnimationFrame(tick);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      vid.pause(); vid.src = "";
      tex.dispose(); mat.dispose(); renderer.dispose();
      document.body.removeChild(container);
    };
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={canvasRef} className="depth-bg-canvas" />;
}
