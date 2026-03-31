import { Link, useLocation } from "react-router-dom";
import { useAdmin } from "./AdminContext";
import "./AdminBar.css";

const PAGE_NAMES = {
  "/": "Accueil",
  "/projects": "Projets",
  "/studio": "Studio",
  "/approach": "Approche",
  "/contact": "Contact",
};

export default function AdminBar() {
  const {
    isAdmin,
    isEditing,
    isDirty,
    startEditing,
    stopEditing,
    saveChanges,
    discardChanges,
    logout,
  } = useAdmin();

  const { pathname } = useLocation();
  const pageName = PAGE_NAMES[pathname] || pathname;

  if (!isAdmin) return null;

  const handleSave = async () => {
    try {
      await saveChanges();
    } catch (err) {
      alert("Erreur lors de la sauvegarde : " + err.message);
    }
  };

  const handleDiscard = () => {
    discardChanges();
    stopEditing();
  };

  return (
    <div className="admin-bar">
      {isEditing ? (
        <>
          <span className="admin-bar__label">
            <span className="admin-bar__editing-dot" />
            ÉDITION EN COURS
          </span>
          <span className="admin-bar__page">— {pageName}</span>
          {isDirty && <span className="admin-bar__dirty">● Modifications non sauvegardées</span>}
          <div className="admin-bar__spacer" />
          <button
            className={`admin-bar__btn admin-bar__btn--save${isDirty ? " is-dirty" : ""}`}
            onClick={handleSave}
          >
            Sauvegarder
          </button>
          <button className="admin-bar__btn admin-bar__btn--cancel" onClick={handleDiscard}>
            Annuler
          </button>
        </>
      ) : (
        <>
          <span className="admin-bar__label">Mode Admin</span>
          <div className="admin-bar__spacer" />
          <button className="admin-bar__btn" onClick={startEditing}>
            Éditer le contenu
          </button>
          <Link className="admin-bar__link" to="/admin/users">
            Utilisateurs
          </Link>
          <Link className="admin-bar__link" to="/admin/dashboard">
            Dashboard
          </Link>
          <button className="admin-bar__btn admin-bar__btn--danger" onClick={logout}>
            Déconnexion
          </button>
        </>
      )}
    </div>
  );
}
