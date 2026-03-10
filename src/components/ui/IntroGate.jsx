import { useRef, useEffect } from "react";
import { gsap } from "gsap";
import "./IntroGate.css";

export default function IntroGate({ onEnter }) {
  const gateRef  = useRef(null);
  const logoRef  = useRef(null);
  const textRef  = useRef(null);
  const btnRef   = useRef(null);

  // Entrance animation
  useEffect(() => {
    const tl = gsap.timeline({ delay: 0.3 });
    tl.from(logoRef.current, {
      y: 24, opacity: 0, duration: 1.1, ease: "power3.out",
    })
    .from(textRef.current.children, {
      y: 16, opacity: 0, duration: 0.7, stagger: 0.12, ease: "power2.out",
    }, "-=0.5")
    .from(btnRef.current, {
      y: 12, opacity: 0, duration: 0.6, ease: "power2.out",
    }, "-=0.3");
  }, []);

  const handleEnter = () => {
    gsap.to(gateRef.current, {
      opacity: 0,
      duration: 0.85,
      ease: "power2.inOut",
      onComplete: onEnter,
    });
  };

  return (
    <div ref={gateRef} className="intro-gate">
      {/* Glass backdrop — depth canvas visible through */}
      <div className="intro-backdrop" />

      <div className="intro-content">
        {/* Logo */}
        <div ref={logoRef} className="intro-logo">
          <img
            src="/images/sublimeV1.svg"
            alt="Sublime"
            className="intro-logo-img"
            onError={(e) => {
              e.currentTarget.style.display = "none";
              e.currentTarget.nextSibling.style.display = "block";
            }}
          />
          <span className="intro-logo-fallback" style={{ display: "none" }}>
            SUBLIME<span>°</span>
          </span>
        </div>

        {/* Navigation hints */}
        <div ref={textRef} className="intro-hints">
          <div className="hint-item">
            <div className="hint-icon">
              <HoldIcon />
            </div>
            <div className="hint-text">
              <strong>Maintenir</strong>
              <span>L'effet se propage en profondeur</span>
            </div>
          </div>
          <div className="hint-sep" />
          <div className="hint-item">
            <div className="hint-icon">
              <ReleaseIcon />
            </div>
            <div className="hint-text">
              <strong>Relâcher</strong>
              <span>On revient — la lecture continue</span>
            </div>
          </div>
          <div className="hint-sep" />
          <div className="hint-item">
            <div className="hint-icon">
              <ScrollIcon />
            </div>
            <div className="hint-text">
              <strong>Défiler</strong>
              <span>Pour naviguer entre les expériences</span>
            </div>
          </div>
        </div>

        {/* Enter CTA */}
        <button ref={btnRef} className="intro-enter" onClick={handleEnter} data-cursor>
          <span className="enter-label">Entrer</span>
          <span className="enter-arrow">→</span>
        </button>
      </div>
    </div>
  );
}

// ─── Inline SVG icons ────────────────────────────────────────────────────────

function HoldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
      <circle cx="12" cy="12" r="9" strokeDasharray="4 2" />
      <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ReleaseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d="M12 3 L12 15" strokeLinecap="round"/>
      <path d="M8 11 L12 15 L16 11" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M6 20 L18 20" strokeLinecap="round" opacity="0.4"/>
    </svg>
  );
}

function ScrollIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
      <rect x="8" y="3" width="8" height="13" rx="4"/>
      <line x1="12" y1="7" x2="12" y2="10" strokeLinecap="round"/>
      <path d="M9 20 L12 23 L15 20" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
