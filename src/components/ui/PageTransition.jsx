import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { gsap } from "gsap";
import "./PageTransition.css";

export default function PageTransition({ children }) {
  const location = useLocation();
  const overlayRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    const content = contentRef.current;

    gsap.fromTo(
      overlay,
      { scaleY: 1, transformOrigin: "top center" },
      {
        scaleY: 0,
        transformOrigin: "top center",
        duration: 0.7,
        ease: "power4.inOut",
        delay: 0.05,
      }
    );

    gsap.fromTo(
      content,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", delay: 0.3 }
    );
  }, [location.pathname]);

  return (
    <>
      <div ref={overlayRef} className="page-overlay" />
      <div ref={contentRef}>{children}</div>
    </>
  );
}
