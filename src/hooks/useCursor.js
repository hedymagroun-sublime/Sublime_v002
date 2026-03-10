import { useEffect, useState, useRef } from "react";
import { gsap } from "gsap";

export function useCursor() {
  const cursorRef = useRef(null);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let posX = mouseX;
    let posY = mouseY;

    const onMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    const tick = () => {
      posX += (mouseX - posX) * 0.12;
      posY += (mouseY - posY) * 0.12;
      gsap.set(cursor, { x: posX, y: posY });
      requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove);
    requestAnimationFrame(tick);

    const links = document.querySelectorAll("a, button, [data-cursor]");
    const enter = () => setHovering(true);
    const leave = () => setHovering(false);

    links.forEach((el) => {
      el.addEventListener("mouseenter", enter);
      el.addEventListener("mouseleave", leave);
    });

    return () => {
      window.removeEventListener("mousemove", onMove);
      links.forEach((el) => {
        el.removeEventListener("mouseenter", enter);
        el.removeEventListener("mouseleave", leave);
      });
    };
  }, []);

  return { cursorRef, hovering };
}
