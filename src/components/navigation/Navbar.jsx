import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { gsap } from "gsap";
import "./Navbar.css";

const links = [
  { label: "Studio",   path: "/studio"   },
  { label: "Projets",  path: "/projects" },
  { label: "Approche", path: "/approach" },
  { label: "Contact",  path: "/contact"  },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname }    = useLocation();
  const isHome          = pathname === "/";
  const menuRef         = useRef(null);
  const itemsRef        = useRef([]);

  // Close on route change
  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    const items = itemsRef.current.filter(Boolean);
    if (open) {
      gsap.to(menuRef.current, { opacity: 1, pointerEvents: "all", duration: 0.35 });
      gsap.fromTo(items,
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, stagger: 0.07, ease: "power3.out", delay: 0.1 }
      );
    } else {
      gsap.to(items, { y: -20, opacity: 0, duration: 0.25, stagger: 0.04 });
      gsap.to(menuRef.current, { opacity: 0, pointerEvents: "none", duration: 0.3, delay: 0.15 });
    }
  }, [open]);

  return (
    <>
      {/* Logo — only on non-home pages */}
      {!isHome && (
        <Link to="/" className="navbar-logo" data-cursor>
          <img src="/images/sublimeV1.svg" alt="Sublime" className="logo-svg"
            onError={(e) => { e.currentTarget.style.display = "none"; e.currentTarget.nextSibling.style.display = "flex"; }}
          />
          <span className="logo-fallback" style={{ display: "none" }}>
            SUBLIME<span className="logo-dot">°</span>
          </span>
        </Link>
      )}

      {/* Burger button — always top-right */}
      <button
        className={`burger ${open ? "open" : ""} ${isHome ? "on-home" : ""}`}
        onClick={() => setOpen(v => !v)}
        aria-label={open ? "Fermer" : "Menu"}
        data-cursor
      >
        <span /><span /><span />
      </button>

      {/* Full-screen menu overlay */}
      <div ref={menuRef} className="menu-overlay" style={{ opacity: 0, pointerEvents: "none" }}>
        <nav className="menu-nav">
          {links.map((l, i) => (
            <Link
              key={l.path}
              to={l.path}
              ref={el => itemsRef.current[i] = el}
              className={`menu-link ${pathname === l.path ? "active" : ""}`}
              data-cursor
            >
              <span className="menu-link-num">0{i + 1}</span>
              <span className="menu-link-label">{l.label}</span>
            </Link>
          ))}
        </nav>

        <div className="menu-footer">
          <p>© {new Date().getFullYear()} Sublime Studio</p>
          <p>Paris — Remote worldwide</p>
        </div>
      </div>

      {/* Bottom logo — only on home */}
      {isHome && (
        <div className="bottom-logo">
          <img src="/images/sublimeV1.svg" alt="Sublime" className="bottom-logo-img"
            onError={(e) => { e.currentTarget.style.display = "none"; e.currentTarget.nextSibling.style.display = "block"; }}
          />
          <span className="bottom-logo-fallback" style={{ display: "none" }}>
            SUBLIME<span>°</span>
          </span>
        </div>
      )}
    </>
  );
}
