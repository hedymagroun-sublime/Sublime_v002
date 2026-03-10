import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ProjectCard from "../components/projects/ProjectCard";
import { projects } from "../data/projects";
import "./Projects.css";

gsap.registerPlugin(ScrollTrigger);

const categories = ["Tous", ...new Set(projects.map((p) => p.category))];

export default function Projects() {
  const [active, setActive] = useState("Tous");
  const gridRef = useRef(null);
  const titleRef = useRef(null);

  const filtered =
    active === "Tous" ? projects : projects.filter((p) => p.category === active);

  useEffect(() => {
    gsap.from(titleRef.current, {
      y: 40,
      opacity: 0,
      duration: 1,
      ease: "power3.out",
      delay: 0.1,
    });
  }, []);

  useEffect(() => {
    const cards = gridRef.current?.querySelectorAll(".project-card");
    if (!cards?.length) return;
    gsap.from(cards, {
      y: 50,
      opacity: 0,
      duration: 0.75,
      stagger: 0.1,
      ease: "power3.out",
    });
  }, [active]);

  return (
    <div className="projects-page">
      <div className="page-header">
        <h1 ref={titleRef} className="page-title">
          <em>Projets</em>
        </h1>
        <p className="page-sub">
          Une sélection de travaux qui reflètent notre approche créative.
        </p>
        <div className="filter-bar">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`filter-btn ${active === cat ? "active" : ""}`}
              onClick={() => setActive(cat)}
              data-cursor
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div ref={gridRef} className="projects-full-grid">
        {filtered.map((project, i) => (
          <ProjectCard key={project.id} project={project} index={i} />
        ))}
      </div>
    </div>
  );
}
