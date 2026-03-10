import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { gsap } from "gsap";
import "./Navbar.css";

const navLinks = [
  { label: "Studio", path: "/studio" },
  { label: "Projets", path: "/projects" },
  { label: "Approche", path: "/approach" },
  { label: "Contact", path: "/contact" },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const navRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    gsap.from(navRef.current, {
      y: -20,
      opacity: 0,
      duration: 1,
      delay: 0.5,
      ease: "power3.out",
    });
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <>
      <nav ref={navRef} className={`navbar ${scrolled ? "scrolled" : ""}`}>
        <Link to="/" className="navbar-logo">
          <span className="logo-text">SUBLIME</span>
          <span className="logo-dot">°</span>
        </Link>

        <div className="navbar-links desktop-only">
          {navLinks.map(({ label, path }) => (
            <Link
              key={path}
              to={path}
              className={`nav-link ${pathname === path ? "active" : ""}`}
              data-cursor
            >
              {label}
            </Link>
          ))}
        </div>

        <button
          className={`menu-toggle mobile-only ${menuOpen ? "open" : ""}`}
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Menu"
        >
          <span />
          <span />
        </button>
      </nav>

      {/* Mobile menu */}
      <div className={`mobile-menu ${menuOpen ? "open" : ""}`}>
        <div className="mobile-menu-inner">
          {navLinks.map(({ label, path }, i) => (
            <Link
              key={path}
              to={path}
              className="mobile-nav-link"
              style={{ transitionDelay: `${i * 0.06}s` }}
            >
              <span className="mobile-nav-index">0{i + 1}</span>
              {label}
            </Link>
          ))}
          <div className="mobile-menu-footer">
            <p>© 2024 Sublime Studio</p>
          </div>
        </div>
      </div>
    </>
  );
}
