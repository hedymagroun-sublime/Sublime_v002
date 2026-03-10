import { useEffect, useRef } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { gsap } from "gsap";
import { projects } from "../data/projects";
import DepthVideoCanvas from "../components/webgl/DepthVideoCanvas";
import "./ProjectDetail.css";

export default function ProjectDetail() {
  const { slug } = useParams();
  const project = projects.find((p) => p.slug === slug);
  const heroRef = useRef(null);
  const infoRef = useRef(null);

  useEffect(() => {
    if (!project) return;
    window.scrollTo(0, 0);
    const tl = gsap.timeline({ delay: 0.1 });
    tl.from(heroRef.current, { scale: 1.05, opacity: 0, duration: 1, ease: "power3.out" })
      .from(infoRef.current?.querySelectorAll(".reveal-item"), {
        y: 30,
        opacity: 0,
        stagger: 0.1,
        duration: 0.8,
        ease: "power3.out",
      }, "-=0.5");
  }, [project]);

  if (!project) return <Navigate to="/projects" replace />;

  const nextProject = projects[(projects.indexOf(project) + 1) % projects.length];

  return (
    <div className="project-detail">
      {/* Hero video — depth parallax full-screen */}
      <div ref={heroRef} className="detail-hero">
        <DepthVideoCanvas
          src={project.videoSrc}
          active={true}
          strength={0.065}
          style={{ position: "absolute", inset: 0 }}
        />
        <div className="detail-hero-overlay" />
      </div>

      {/* Info section */}
      <div ref={infoRef} className="detail-info">
        <div className="detail-meta">
          <span className="reveal-item">{project.category}</span>
          <span className="reveal-item separator">—</span>
          <span className="reveal-item">{project.year}</span>
        </div>
        <h1 className="detail-title reveal-item">{project.title}</h1>
        <p className="detail-desc reveal-item">{project.description}</p>
        <div className="detail-tags reveal-item">
          {project.tags.map((tag) => (
            <span key={tag} className="project-tag">{tag}</span>
          ))}
        </div>
      </div>

      {/* Content blocks */}
      <div className="detail-content">
        <div className="content-block text-block">
          <h2 className="block-title">Contexte & Enjeux</h2>
          <p className="block-body">
            Ce projet représente une exploration approfondie des possibilités
            créatives à l'intersection de la technologie et du design. Notre
            équipe a travaillé en étroite collaboration avec le client pour
            définir une vision unique et cohérente.
          </p>
        </div>

        <div className="content-block media-block">
          <div className="content-video-wrap">
            <DepthVideoCanvas
              src={project.videoSrc}
              active={true}
              strength={0.05}
              style={{ position: "absolute", inset: 0 }}
            />
          </div>
        </div>

        <div className="content-block text-block">
          <h2 className="block-title">Process créatif</h2>
          <p className="block-body">
            Nous avons adopté une approche itérative en alternant phases de
            recherche visuelle, prototypage rapide et validation avec le client.
            Chaque décision créative a été guidée par les objectifs stratégiques
            et les contraintes techniques du projet.
          </p>
        </div>
      </div>

      {/* Next project */}
      <div className="next-project">
        <p className="next-label">Projet suivant</p>
        <Link
          to={`/projects/${nextProject.slug}`}
          className="next-link"
          data-cursor
          data-cursor-label="Next"
        >
          <span className="next-title">{nextProject.title}</span>
          <span className="next-arrow">→</span>
        </Link>
      </div>
    </div>
  );
}
