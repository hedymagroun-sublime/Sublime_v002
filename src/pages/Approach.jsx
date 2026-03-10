import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./Approach.css";

gsap.registerPlugin(ScrollTrigger);

const steps = [
  { n: "01", title: "Écoute & Stratégie", body: "Avant de créer, nous comprenons. Chaque projet commence par une immersion profonde dans l'univers du client, ses objectifs et son audience." },
  { n: "02", title: "Exploration Créative", body: "Nous explorons large, sans censure. Directions artistiques multiples, références croisées, prise de risque contrôlée." },
  { n: "03", title: "Production & Craft", body: "L'execution est tout. Chaque pixel, chaque frame, chaque interaction est pensée avec soin et réalisée avec exigence." },
  { n: "04", title: "Livraison & Suivi", body: "Nous accompagnons nos clients au-delà de la livraison — adaptation, optimisation, évolution." },
];

export default function Approach() {
  const pageRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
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
  }, []);

  return (
    <div className="approach-page" ref={pageRef}>
      <div className="page-header">
        <h1 className="page-title approach-title">
          <em>Approche</em>
        </h1>
        <p className="page-sub approach-intro">
          Notre méthode est une alchimie entre intuition créative et rigueur stratégique.
        </p>
      </div>

      <div className="steps-section">
        {steps.map((s, i) => (
          <div key={s.n} className="step-item">
            <div className="step-number">{s.n}</div>
            <div className="step-content">
              <h3 className="step-title">{s.title}</h3>
              <p className="step-body">{s.body}</p>
            </div>
            <div className="step-line" />
          </div>
        ))}
      </div>

      <div className="approach-cta">
        <p className="cta-quote">
          "La simplicité est la sophistication ultime."
        </p>
        <span className="cta-author">— Léonard de Vinci</span>
      </div>
    </div>
  );
}
