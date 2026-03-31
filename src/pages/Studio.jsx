import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useAdmin } from "../admin/AdminContext";
import EditableText from "../admin/components/EditableText";
import EditableMedia from "../admin/components/EditableMedia";
import "./Studio.css";

gsap.registerPlugin(ScrollTrigger);

const DEFAULT_MANIFESTO =
  "Sublime est né d'une conviction simple : les meilleures créations naissent à l'intersection de la rigueur artisanale et de l'innovation technologique. Nous concevons des expériences qui ne se contentent pas d'être belles — elles racontent quelque chose de vrai.";

const DEFAULT_TEAM = [
  { name: "Hedy Magroun", role: "Direction Créative & Fondateur", img: "/textures/team-01.jpg" },
  { name: "Studio Team", role: "Motion Design & 3D", img: "/textures/team-02.jpg" },
  { name: "Creative Lab", role: "Développement & WebGL", img: "/textures/team-03.jpg" },
];

const DEFAULT_SERVICES = [
  { number: "01", title: "Direction Artistique", desc: "Identités visuelles, guidelines de marque, systèmes graphiques cohérents." },
  { number: "02", title: "Motion Design", desc: "Animation de marque, films institutionnels, génériques, social motion." },
  { number: "03", title: "Digital & WebGL", desc: "Sites immersifs, expériences 3D temps réel, installations interactives." },
  { number: "04", title: "Production Audiovisuelle", desc: "Direction de production, shooting, post-production cinématographique." },
];

const DEFAULT_VALUES = ["Authenticité", "Précision", "Expérimentation", "Impact"];

export default function Studio() {
  const pageRef = useRef(null);
  const { content, isEditing } = useAdmin();

  const studioData = content?.studio || {};
  const team     = studioData.team     || DEFAULT_TEAM;
  const services = studioData.services || DEFAULT_SERVICES;
  const values   = studioData.values   || DEFAULT_VALUES;
  const headings = studioData.headings || {};

  useEffect(() => {
    window.scrollTo(0, 0);
    if (isEditing) return;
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
  }, [isEditing]);

  return (
    <div className="studio-page" ref={pageRef}>
      <div style={{ position: "relative", zIndex: 1 }}>

      {/* Manifesto */}
      <section className="manifesto animate-in">
        <EditableText
          id="studio.manifesto"
          tag="p"
          className="manifesto-text"
          multiline
        >
          {studioData.manifesto ?? DEFAULT_MANIFESTO}
        </EditableText>
      </section>

      {/* Services */}
      <section className="services-section">
        <EditableText id="studio.headings.services" tag="h2" className="section-heading animate-in">
            {headings.services ?? "Expertises"}
          </EditableText>
        <div className="services-grid">
          {services.map((s, i) => (
            <div key={s.number ?? i} className="service-item animate-in">
              <span className="service-number">
                <EditableText id={`studio.services.${i}.number`} tag="span">
                  {s.number}
                </EditableText>
              </span>
              <div>
                <EditableText id={`studio.services.${i}.title`} tag="h3" className="service-title">
                  {s.title}
                </EditableText>
                <EditableText id={`studio.services.${i}.desc`} tag="p" className="service-desc" multiline>
                  {s.desc}
                </EditableText>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Team */}
      <section className="team-section">
        <EditableText id="studio.headings.team" tag="h2" className="section-heading animate-in">
            {headings.team ?? "Équipe"}
          </EditableText>
        <div className="team-grid">
          {team.map((member, i) => (
            <div key={i} className="team-member animate-in">
              <div className="member-img-wrap">
                <EditableMedia
                  id={`studio.team.${i}.img`}
                  type="image"
                  src={member.img}
                  alt={member.name}
                  className="member-img"
                />
              </div>
              <EditableText id={`studio.team.${i}.name`} tag="h3" className="member-name">
                {member.name}
              </EditableText>
              <EditableText id={`studio.team.${i}.role`} tag="p" className="member-role">
                {member.role}
              </EditableText>
            </div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="values-section animate-in">
        <div className="values-inner">
          <EditableText id="studio.headings.values" tag="h2" className="values-heading">
              {headings.values ?? "Ce qui nous guide"}
            </EditableText>
          <div className="values-list">
            {values.map((v, i) => (
              <EditableText key={i} id={`studio.values.${i}`} tag="span" className="value-item">
                {v}
              </EditableText>
            ))}
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
