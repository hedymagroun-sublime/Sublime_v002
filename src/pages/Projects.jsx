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

  const filtered =
    active === "Tous" ? projects : projects.filter((p) => p.category === active);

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
      <div style={{ position: "relative", zIndex: 1 }}>

      <div ref={gridRef} className="projects-full-grid">
        {filtered.map((project, i) => (
          <ProjectCard key={project.id} project={project} index={i} />
        ))}
      </div>
      </div>
    </div>
  );
}
