import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useAdmin } from "../admin/AdminContext";
import EditableText from "../admin/components/EditableText";
import "./Approach.css";

gsap.registerPlugin(ScrollTrigger);

const DEFAULT_STEPS = [
  { n: "01", title: "Écoute & Stratégie", body: "Avant de créer, nous comprenons. Chaque projet commence par une immersion profonde dans l'univers du client, ses objectifs et son audience." },
  { n: "02", title: "Exploration Créative", body: "Nous explorons large, sans censure. Directions artistiques multiples, références croisées, prise de risque contrôlée." },
  { n: "03", title: "Production & Craft", body: "L'execution est tout. Chaque pixel, chaque frame, chaque interaction est pensée avec soin et réalisée avec exigence." },
  { n: "04", title: "Livraison & Suivi", body: "Nous accompagnons nos clients au-delà de la livraison — adaptation, optimisation, évolution." },
];

export default function Approach() {
  const pageRef = useRef(null);
  const { content, isEditing } = useAdmin();

  const approachData = content?.approach || {};
  const steps = approachData.steps || DEFAULT_STEPS;

  useEffect(() => {
    window.scrollTo(0, 0);
    if (isEditing) return;
    const items = pageRef.current?.querySelectorAll(".step-item, .approach-intro, .approach-title");
    items?.forEach((el) => {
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
    <div className="approach-page" ref={pageRef}>
      <div style={{ position: "relative", zIndex: 1 }}>

      <div className="steps-section">
        {steps.map((s, i) => (
          <div key={s.n ?? i} className="step-item">
            <div className="step-number">
              <EditableText id={`approach.steps.${i}.n`} tag="span">
                {s.n}
              </EditableText>
            </div>
            <div className="step-content">
              <EditableText id={`approach.steps.${i}.title`} tag="h3" className="step-title">
                {s.title}
              </EditableText>
              <EditableText id={`approach.steps.${i}.body`} tag="p" className="step-body" multiline>
                {s.body}
              </EditableText>
            </div>
            <div className="step-line" />
          </div>
        ))}
      </div>

      <div className="approach-cta">
        <p className="cta-quote">
          &#8220;<EditableText id="approach.quote" tag="span">
            {approachData.quote ?? "La simplicité est la sophistication ultime."}
          </EditableText>&#8221;
        </p>
        <span className="cta-author">
          — <EditableText id="approach.quoteAuthor" tag="span">
            {approachData.quoteAuthor ?? "Léonard de Vinci"}
          </EditableText>
        </span>
      </div>
      </div>
    </div>
  );
}
