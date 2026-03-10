import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { gsap } from "gsap";
import DepthVideoCanvas from "../webgl/DepthVideoCanvas";
import "./ProjectCard.css";

export default function ProjectCard({ project, index }) {
  const cardRef    = useRef(null);
  const overlayRef = useRef(null);
  const [active, setActive] = useState(false);

  const handleEnter = () => {
    setActive(true);
    gsap.to(overlayRef.current, { opacity: 0, duration: 0.5 });
    gsap.to(cardRef.current, { scale: 1.02, duration: 0.5, ease: "power2.out" });
  };

  const handleLeave = () => {
    setActive(false);
    gsap.to(overlayRef.current, { opacity: 1, duration: 0.5 });
    gsap.to(cardRef.current, { scale: 1, duration: 0.5, ease: "power2.out" });
  };

  return (
    <Link
      to={`/projects/${project.slug}`}
      className="project-card"
      ref={cardRef}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      data-cursor
      data-cursor-label="Voir"
      style={{ "--accent": project.color }}
    >
      <div className="project-card-media">
        <DepthVideoCanvas
          src={project.videoSrc}
          active={active}
          strength={0.04}
          style={{ position: "absolute", inset: 0 }}
        />
        <div ref={overlayRef} className="project-overlay">
          <div className="overlay-bg" style={{ background: `${project.color}22` }} />
        </div>
      </div>

      <div className="project-card-info">
        <div className="project-meta">
          <span className="project-index">{String(index + 1).padStart(2, "0")}</span>
          <span className="project-category">{project.category}</span>
          <span className="project-year">{project.year}</span>
        </div>
        <h3 className="project-title">{project.title}</h3>
        <div className="project-tags">
          {project.tags.map((tag) => (
            <span key={tag} className="project-tag">{tag}</span>
          ))}
        </div>
      </div>
    </Link>
  );
}
