import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAdmin } from "../AdminContext";
import "../admin.css";

export default function AdminDashboard() {
  const { user, content, authHeader, logout, startEditing } = useAdmin();
  const navigate = useNavigate();
  const [userCount, setUserCount] = useState(null);

  useEffect(() => {
    fetch("/api/users", { headers: authHeader })
      .then((r) => r.ok ? r.json() : [])
      .then((users) => setUserCount(Array.isArray(users) ? users.length : 0))
      .catch(() => setUserCount(0));
  }, [authHeader]);

  const contentSections = Object.keys(content || {}).length;

  const handleEditSite = () => {
    startEditing();
    navigate("/");
  };

  const handleLogout = async () => {
    await logout();
    navigate("/admin", { replace: true });
  };

  return (
    <div className="admin-page">
      <div className="admin-dashboard">
        <Link to="/" className="admin-nav-back">← Retour au site</Link>

        <div className="admin-dashboard__header">
          <div>
            <h1 className="admin-dashboard__title">Dashboard</h1>
            <p className="admin-dashboard__subtitle">
              Connecté en tant que <strong style={{ color: "#c0392b" }}>{user?.username}</strong>
              {" "}({user?.role})
            </p>
          </div>
          <div className="admin-dashboard__actions">
            <button className="admin-btn" onClick={handleEditSite}>
              Éditer le site
            </button>
            <Link to="/admin/users" className="admin-btn admin-btn--ghost">
              Gérer les utilisateurs
            </Link>
            <button className="admin-btn admin-btn--danger" onClick={handleLogout}>
              Déconnexion
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="admin-stats">
          <div className="admin-stat-card">
            <div className="admin-stat-card__value">{userCount ?? "…"}</div>
            <div className="admin-stat-card__label">Utilisateurs</div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-card__value">{contentSections}</div>
            <div className="admin-stat-card__label">Sections de contenu</div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-card__value">
              {content?.studio?.services?.length ?? 0}
            </div>
            <div className="admin-stat-card__label">Services</div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-card__value">
              {content?.home?.experiences?.length ?? 0}
            </div>
            <div className="admin-stat-card__label">Expériences</div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="admin-section">
          <div className="admin-section__header">
            <h2 className="admin-section__title">Actions rapides</h2>
          </div>
          <div className="admin-section__body">
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <button className="admin-btn" onClick={handleEditSite}>
                Éditer le contenu en live
              </button>
              <Link to="/admin/users" className="admin-btn admin-btn--ghost">
                Gérer les utilisateurs
              </Link>
              <Link to="/studio" className="admin-btn admin-btn--ghost">
                Voir Studio
              </Link>
              <Link to="/approach" className="admin-btn admin-btn--ghost">
                Voir Approche
              </Link>
              <Link to="/contact" className="admin-btn admin-btn--ghost">
                Voir Contact
              </Link>
            </div>
          </div>
        </div>

        {/* Content overview */}
        <div className="admin-section">
          <div className="admin-section__header">
            <h2 className="admin-section__title">Sections éditables</h2>
          </div>
          <div className="admin-section__body">
            {Object.keys(content || {}).length === 0 ? (
              <p className="admin-empty">Chargement du contenu…</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {Object.keys(content).map((section) => (
                  <div
                    key={section}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 0",
                      borderBottom: "1px solid #1a1a1a",
                      fontSize: "13px",
                      color: "#ccc",
                    }}
                  >
                    <span style={{ textTransform: "capitalize", color: "#888", fontFamily: "monospace" }}>
                      {section}
                    </span>
                    <span style={{ color: "#444", fontSize: "11px" }}>
                      {typeof content[section] === "object"
                        ? `${Object.keys(content[section]).length} champ(s)`
                        : "1 champ"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
