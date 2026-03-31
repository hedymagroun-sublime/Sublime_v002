import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import "./Cursor.css";

export default function Cursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const [label, setLabel] = useState("");

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx, ry = my;

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      gsap.to(dot, { x: mx, y: my, duration: 0.05 });
    };

    const tick = () => {
      rx += (mx - rx) * 0.1;
      ry += (my - ry) * 0.1;
      gsap.set(ring, { x: rx, y: ry });
      requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove);
    requestAnimationFrame(tick);

    const onOver = (e) => {
      const el = e.target.closest('[data-cursor], a, button');
      if (!el) return;
      const lbl = el.dataset.cursorLabel || "";
      setLabel(lbl);
      gsap.to(ring, { scale: lbl ? 2.5 : 1.6, duration: 0.35, ease: "power2.out" });
      gsap.to(dot, { scale: 0, duration: 0.2 });
    };
    const onOut = (e) => {
      const el = e.target.closest('[data-cursor], a, button');
      if (!el || el.contains(e.relatedTarget)) return;
      setLabel("");
      gsap.to(ring, { scale: 1, duration: 0.35, ease: "power2.out" });
      gsap.to(dot, { scale: 1, duration: 0.2 });
    };
    document.addEventListener('mouseover', onOver);
    document.addEventListener('mouseout', onOut);

    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseout', onOut);
    };
  }, []);

  return (
    <>
      <div ref={dotRef} className="cursor-dot" />
      <div ref={ringRef} className="cursor-ring">
        {label && <span className="cursor-label">{label}</span>}
      </div>
    </>
  );
}
