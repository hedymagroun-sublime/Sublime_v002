import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { useAdmin } from "../admin/AdminContext";
import EditableText from "../admin/components/EditableText";
import "./Contact.css";

export default function Contact() {
  const formRef = useRef(null);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", message: "", budget: "" });

  const { content, isEditing } = useAdmin();
  const contactData = content?.contact || {};

  useEffect(() => {
    window.scrollTo(0, 0);
    if (isEditing) return;
    gsap.from(formRef.current?.querySelectorAll(".form-group, .contact-headline, .contact-info-item"), {
      y: 30,
      opacity: 0,
      stagger: 0.08,
      duration: 0.8,
      ease: "power3.out",
      delay: 0.2,
    });
  }, [isEditing]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
  };

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  return (
    <div className="contact-page">
      <div style={{ position: "relative", zIndex: 1 }}>

      <div className="contact-layout" ref={formRef}>
        {/* Info */}
        <div className="contact-info">
          <EditableText
            id="contact.intro"
            tag="p"
            className="contact-intro"
            multiline
          >
            {contactData.intro ?? "Vous avez un projet ambitieux ? Parlons-en autour d'un café virtuel. Nous répondons sous 24h."}
          </EditableText>

          <div className="contact-info-item">
            <span className="info-label">Email</span>
            <a
              href={`mailto:${contactData.email ?? "hello@sublime-studio.com"}`}
              className="info-value"
              data-cursor
            >
              <EditableText id="contact.email" tag="span">
                {contactData.email ?? "hello@sublime-studio.com"}
              </EditableText>
            </a>
          </div>

          <div className="contact-info-item">
            <span className="info-label">Basé à</span>
            <span className="info-value">
              <EditableText id="contact.location" tag="span">
                {contactData.location ?? "Paris, France — Remote worldwide"}
              </EditableText>
            </span>
          </div>

          <div className="contact-info-item">
            <span className="info-label">Instagram</span>
            <a href={contactData.instagramUrl ?? "#"} className="info-value" data-cursor>
              <EditableText id="contact.instagram" tag="span">
                {contactData.instagram ?? "@sublime.studio"}
              </EditableText>
            </a>
          </div>

          <div className="contact-info-item">
            <span className="info-label">LinkedIn</span>
            <a href={contactData.linkedinUrl ?? "#"} className="info-value" data-cursor>
              <EditableText id="contact.linkedin" tag="span">
                {contactData.linkedin ?? "Sublime Studio"}
              </EditableText>
            </a>
          </div>
        </div>

        {/* Form */}
        <div className="contact-form-wrap">
          {sent ? (
            <div className="form-success">
              <h2>Message envoyé.</h2>
              <p>Nous reviendrons vers vous très rapidement.</p>
            </div>
          ) : (
            <form className="contact-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Votre nom</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="John Doe"
                  required
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="john@company.com"
                  required
                />
              </div>
              <div className="form-group">
                <label>Budget estimé</label>
                <select name="budget" value={form.budget} onChange={handleChange}>
                  <option value="">Sélectionner</option>
                  <option>–5 000€</option>
                  <option>5 000€ – 15 000€</option>
                  <option>15 000€ – 50 000€</option>
                  <option>+50 000€</option>
                </select>
              </div>
              <div className="form-group full-width">
                <label>Votre projet</label>
                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  placeholder="Décrivez votre projet, vos objectifs et le contexte..."
                  rows={6}
                  required
                />
              </div>
              <button type="submit" className="btn-primary submit-btn" data-cursor>
                Envoyer le message
              </button>
            </form>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
