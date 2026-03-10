import { Link } from "react-router-dom";
import "./Footer.css";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="footer-brand">
          <span className="footer-logo">SUBLIME<span className="logo-dot">°</span></span>
          <p className="footer-tagline">Créer ce qui résonne.</p>
        </div>
        <nav className="footer-nav">
          <div className="footer-col">
            <span className="footer-col-title">Navigation</span>
            <Link to="/" data-cursor>Accueil</Link>
            <Link to="/projects" data-cursor>Projets</Link>
            <Link to="/studio" data-cursor>Studio</Link>
            <Link to="/approach" data-cursor>Approche</Link>
            <Link to="/contact" data-cursor>Contact</Link>
          </div>
          <div className="footer-col">
            <span className="footer-col-title">Social</span>
            <a href="#" data-cursor>Instagram</a>
            <a href="#" data-cursor>LinkedIn</a>
            <a href="#" data-cursor>Behance</a>
            <a href="#" data-cursor>Dribbble</a>
          </div>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Sublime Studio. Tous droits réservés.</span>
        <span>Paris, France</span>
      </div>
    </footer>
  );
}
