import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAdmin } from "../AdminContext";
import "../admin.css";

export default function AdminUsers() {
  const { user: currentUser, authHeader } = useAdmin();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Add user form
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("editor");
  const [addLoading, setAddLoading] = useState(false);

  // Password change state: { [userId]: string }
  const [pwdInputs, setPwdInputs] = useState({});
  const [pwdVisible, setPwdVisible] = useState({});

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users", { headers: authHeader });
      if (res.status === 401 || res.status === 403) {
        navigate("/admin", { replace: true });
        return;
      }
      const data = await res.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      setError("Impossible de charger les utilisateurs.");
    } finally {
      setLoading(false);
    }
  }, [authHeader, navigate]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleAddUser = async (e) => {
    e.preventDefault();
    setError("");
    setAddLoading(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify({ username: newUsername, password: newPassword, role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur création");
      setNewUsername("");
      setNewPassword("");
      setNewRole("editor");
      showSuccess(`Utilisateur "${data.username}" créé.`);
      fetchUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setAddLoading(false);
    }
  };

  const handleDelete = async (id, username) => {
    if (!window.confirm(`Supprimer l'utilisateur "${username}" ?`)) return;
    setError("");
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "DELETE",
        headers: authHeader,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur suppression");
      showSuccess(`Utilisateur "${username}" supprimé.`);
      fetchUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const togglePwdForm = (id) => {
    setPwdVisible((prev) => ({ ...prev, [id]: !prev[id] }));
    setPwdInputs((prev) => ({ ...prev, [id]: "" }));
  };

  const handleChangePassword = async (e, id) => {
    e.preventDefault();
    const pwd = pwdInputs[id];
    if (!pwd) return;
    setError("");
    try {
      const res = await fetch(`/api/users/${id}/password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify({ password: pwd }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur changement mdp");
      setPwdVisible((prev) => ({ ...prev, [id]: false }));
      setPwdInputs((prev) => ({ ...prev, [id]: "" }));
      showSuccess("Mot de passe mis à jour.");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-users">
        <Link to="/admin/dashboard" className="admin-nav-back">← Dashboard</Link>

        <div className="admin-users__header">
          <h1 className="admin-users__title">Utilisateurs</h1>
        </div>

        {successMsg && <div className="admin-success-msg">{successMsg}</div>}
        {error && <div className="admin-error" style={{ marginBottom: 16 }}>{error}</div>}

        {/* Add user form */}
        <div className="admin-section" style={{ marginBottom: 32 }}>
          <div className="admin-section__header">
            <h2 className="admin-section__title">Ajouter un utilisateur</h2>
          </div>
          <div className="admin-section__body">
            <form className="admin-add-user-form" onSubmit={handleAddUser}>
              <div className="admin-form-group">
                <label>Identifiant</label>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  required
                  placeholder="username"
                  disabled={addLoading}
                />
              </div>
              <div className="admin-form-group">
                <label>Mot de passe</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  disabled={addLoading}
                />
              </div>
              <div className="admin-form-group">
                <label>Rôle</label>
                <select value={newRole} onChange={(e) => setNewRole(e.target.value)} disabled={addLoading}>
                  <option value="admin">admin</option>
                  <option value="editor">editor</option>
                </select>
              </div>
              <button type="submit" className="admin-btn" disabled={addLoading}>
                {addLoading ? "…" : "Créer"}
              </button>
            </form>
          </div>
        </div>

        {/* Users table */}
        <div className="admin-section">
          <div className="admin-section__header">
            <h2 className="admin-section__title">
              Liste ({users.length})
            </h2>
          </div>
          <div style={{ overflowX: "auto" }}>
            {loading ? (
              <p className="admin-empty">Chargement…</p>
            ) : users.length === 0 ? (
              <p className="admin-empty">Aucun utilisateur.</p>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Identifiant</th>
                    <th>Rôle</th>
                    <th>Créé le</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <>
                      <tr key={u.id}>
                        <td>
                          {u.username}
                          {u.id === currentUser?.id && (
                            <span
                              style={{
                                fontSize: "10px",
                                color: "#555",
                                marginLeft: "8px",
                                background: "#1a1a1a",
                                padding: "2px 6px",
                                borderRadius: "3px",
                              }}
                            >
                              vous
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={`admin-badge admin-badge--${u.role}`}>{u.role}</span>
                        </td>
                        <td style={{ color: "#555", fontSize: "12px" }}>
                          {new Date(u.createdAt).toLocaleDateString("fr-FR", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </td>
                        <td>
                          <div className="admin-table__actions">
                            <button
                              className="admin-btn admin-btn--ghost admin-btn--sm"
                              onClick={() => togglePwdForm(u.id)}
                            >
                              {pwdVisible[u.id] ? "Annuler" : "Changer mdp"}
                            </button>
                            {u.id !== currentUser?.id && (
                              <button
                                className="admin-btn admin-btn--danger admin-btn--sm"
                                onClick={() => handleDelete(u.id, u.username)}
                              >
                                Supprimer
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {pwdVisible[u.id] && (
                        <tr key={`${u.id}-pwd`}>
                          <td colSpan={4} style={{ paddingTop: 0 }}>
                            <form
                              className="admin-inline-form"
                              onSubmit={(e) => handleChangePassword(e, u.id)}
                            >
                              <input
                                type="password"
                                placeholder="Nouveau mot de passe"
                                value={pwdInputs[u.id] || ""}
                                onChange={(ev) =>
                                  setPwdInputs((prev) => ({ ...prev, [u.id]: ev.target.value }))
                                }
                                required
                              />
                              <button type="submit" className="admin-btn admin-btn--success admin-btn--sm">
                                Valider
                              </button>
                            </form>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
