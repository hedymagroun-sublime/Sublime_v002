import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import WebGLBackground from "../components/webgl/WebGLBackground";
import ProjectCard from "../components/projects/ProjectCard";
import { projects } from "../data/projects";
import "./Home.css";

gsap.registerPlugin(ScrollTrigger);

export default function Home() {
  const heroRef = useRef(null);
  const headlineRef = useRef(null);
  const subRef = useRef(null);
  const ctaRef = useRef(null);
  const gridRef = useRef(null);

  useEffect(() => {
    const tl = gsap.timeline({ delay: 0.2 });

    tl.from(headlineRef.current.querySelectorAll(".word"), {
      y: "110%",
      duration: 1,
      stagger: 0.08,
      ease: "power4.out",
    })
      .from(subRef.current, { opacity: 0, y: 20, duration: 0.8 }, "-=0.4")
      .from(ctaRef.current, { opacity: 0, y: 16, duration: 0.6 }, "-=0.4");

    // Stagger project cards on scroll
    const cards = gridRef.current?.querySelectorAll(".project-card");
    if (cards?.length) {
      gsap.from(cards, {
        scrollTrigger: {
          trigger: gridRef.current,
          start: "top 85%",
        },
        y: 60,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        ease: "power3.out",
      });
    }

    return () => ScrollTrigger.getAll().forEach((t) => t.kill());
  }, []);

  const headline = ["Nous créons", "des expériences", "qui résonnent."];

  return (
    <div className="home">
      <WebGLBackground />

      {/* Hero */}
      <section className="hero" ref={heroRef}>
        <div className="hero-content">
          <h1 ref={headlineRef} className="hero-headline">
            {headline.map((line, i) => (
              <span key={i} className="line-wrap">
                <span className="word">{line}</span>
              </span>
            ))}
          </h1>
          <p ref={subRef} className="hero-sub">
            Studio créatif spécialisé en direction artistique,
            <br />
            motion design & expériences digitales immersives.
          </p>
          <div ref={ctaRef} className="hero-cta">
            <Link to="/projects" className="btn-primary" data-cursor>
              Découvrir les projets
            </Link>
            <Link to="/studio" className="btn-ghost" data-cursor>
              Notre approche
            </Link>
          </div>
        </div>

        <div className="hero-scroll-hint">
          <div className="scroll-line" />
          <span>Défiler</span>
        </div>
      </section>

      {/* Featured reel */}
      <section className="reel-section">
        <div className="reel-wrapper" data-cursor data-cursor-label="Play">
          <video
            className="reel-video"
            autoPlay
            muted
            loop
            playsInline
            poster="/textures/reel-poster.jpg"
          >
            <source src="/videos/showreel.mp4" type="video/mp4" />
          </video>
          <div className="reel-overlay">
            <span className="reel-label">Showreel 2024</span>
          </div>
        </div>
      </section>

      {/* Selected projects */}
      <section className="projects-section">
        <div className="section-header">
          <h2 className="section-title">
            <span className="title-number">01</span>
            Projets sélectionnés
          </h2>
          <Link to="/projects" className="see-all-link" data-cursor>
            Tous les projets →
          </Link>
        </div>
        <div ref={gridRef} className="projects-grid">
          {projects.slice(0, 4).map((project, i) => (
            <ProjectCard key={project.id} project={project} index={i} />
          ))}
        </div>
      </section>

      {/* Studio teaser */}
      <section className="studio-teaser">
        <div className="studio-teaser-inner">
          <p className="teaser-label">Studio</p>
          <h2 className="teaser-headline">
            Un collectif de créatifs <br />
            obsédés par <em>le détail.</em>
          </h2>
          <p className="teaser-body">
            Fondé en 2018, Sublime est un studio indépendant qui conçoit des
            identités visuelles, des expériences digitales et des films de
            marque pour des clients exigeants à travers le monde.
          </p>
          <Link to="/studio" className="btn-primary" data-cursor>
            Qui sommes-nous
          </Link>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="contact-cta">
        <h2 className="contact-headline">
          Un projet en tête ?<br />
          <em>Parlons-en.</em>
        </h2>
        <Link to="/contact" className="btn-primary large" data-cursor>
          Démarrer un projet
        </Link>
      </section>
    </div>
  );
}
