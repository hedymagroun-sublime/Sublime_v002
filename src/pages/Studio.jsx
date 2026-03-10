import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./Studio.css";

gsap.registerPlugin(ScrollTrigger);

const team = [
  { name: "Hedy Magroun", role: "Direction Créative & Fondateur", img: "/textures/team-01.jpg" },
  { name: "Studio Team", role: "Motion Design & 3D", img: "/textures/team-02.jpg" },
  { name: "Creative Lab", role: "Développement & WebGL", img: "/textures/team-03.jpg" },
];

const services = [
  { number: "01", title: "Direction Artistique", desc: "Identités visuelles, guidelines de marque, systèmes graphiques cohérents." },
  { number: "02", title: "Motion Design", desc: "Animation de marque, films institutionnels, génériques, social motion." },
  { number: "03", title: "Digital & WebGL", desc: "Sites immersifs, expériences 3D temps réel, installations interactives." },
  { number: "04", title: "Production Audiovisuelle", desc: "Direction de production, shooting, post-production cinématographique." },
];

export default function Studio() {
  const pageRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const items = pageRef.current?.querySelectorAll(".animate-in");
    if (!items?.length) return;

    items.forEach((el) => {
      gsap.from(el, {
        scrollTrigger: { trigger: el, start: "top 88%" },
        y: 40,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
      });
    });

    return () => ScrollTrigger.getAll().forEach((t) => t.kill());
  }, []);

  return (
    <div className="studio-page" ref={pageRef}>
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title animate-in">
          <em>Studio</em>
        </h1>
        <p className="page-sub animate-in">
          Un atelier créatif fondé sur l'exigence et la curiosité.
        </p>
      </div>

      {/* Manifesto */}
      <section className="manifesto animate-in">
        <p className="manifesto-text">
          Sublime est né d'une conviction simple : les meilleures créations
          naissent à l'intersection de la rigueur artisanale et de l'innovation
          technologique. Nous concevons des expériences qui ne se contentent pas
          d'être belles — elles racontent quelque chose de vrai.
        </p>
      </section>

      {/* Services */}
      <section className="services-section">
        <h2 className="section-heading animate-in">Expertises</h2>
        <div className="services-grid">
          {services.map((s) => (
            <div key={s.number} className="service-item animate-in">
              <span className="service-number">{s.number}</span>
              <div>
                <h3 className="service-title">{s.title}</h3>
                <p className="service-desc">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Team */}
      <section className="team-section">
        <h2 className="section-heading animate-in">Équipe</h2>
        <div className="team-grid">
          {team.map((member, i) => (
            <div key={i} className="team-member animate-in">
              <div className="member-img-wrap">
                <img src={member.img} alt={member.name} className="member-img" />
              </div>
              <h3 className="member-name">{member.name}</h3>
              <p className="member-role">{member.role}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="values-section animate-in">
        <div className="values-inner">
          <h2 className="values-heading">Ce qui nous guide</h2>
          <div className="values-list">
            {["Authenticité", "Précision", "Expérimentation", "Impact"].map((v) => (
              <span key={v} className="value-item">{v}</span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
