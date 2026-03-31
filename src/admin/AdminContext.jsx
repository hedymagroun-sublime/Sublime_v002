import { createContext, useContext, useState, useEffect, useCallback } from "react";

const AdminContext = createContext(null);

// Resolve a dot-path like "studio.services.0.title" on an object
function getByPath(obj, path) {
  if (!path || !obj) return undefined;
  return path.split(".").reduce((acc, key) => {
    if (acc == null) return undefined;
    return acc[key];
  }, obj);
}

// Set a value at dot-path, returning a new (deep-cloned) object
function setByPath(obj, path, value) {
  const keys = path.split(".");
  const clone = JSON.parse(JSON.stringify(obj || {}));
  let cur = clone;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    if (cur[k] == null || typeof cur[k] !== "object") {
      // If next key is a number, create array, else object
      cur[k] = isNaN(Number(keys[i + 1])) ? {} : [];
    }
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = value;
  return clone;
}

// Deep merge pendingChanges onto content
function deepMerge(base, overrides) {
  if (!overrides || Object.keys(overrides).length === 0) return base;
  const result = JSON.parse(JSON.stringify(base));
  for (const [key, value] of Object.entries(overrides)) {
    if (value && typeof value === "object" && !Array.isArray(value) && result[key] && typeof result[key] === "object") {
      result[key] = deepMerge(result[key], value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

export function AdminProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("admin_token") || null);
  const [user, setUser] = useState(null);
  const [content, setContent] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [pendingChanges, setPendingChanges] = useState({});
  const [isDirty, setIsDirty] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const isAdmin = !!token && !!user;

  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

  // Fetch content on mount
  useEffect(() => {
    fetch("/api/content")
      .then((r) => r.json())
      .then((data) => setContent(data))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  // Restore user from token
  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    fetch("/api/auth/me", { headers: authHeader })
      .then((r) => {
        if (!r.ok) throw new Error("Invalid token");
        return r.json();
      })
      .then((data) => setUser(data.user))
      .catch(() => {
        setToken(null);
        localStorage.removeItem("admin_token");
        setUser(null);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Body offset for admin bar
  useEffect(() => {
    if (isAdmin) {
      document.body.style.paddingTop = "48px";
      document.body.classList.add("has-admin-bar");
    } else {
      document.body.style.paddingTop = "";
      document.body.classList.remove("has-admin-bar");
    }
    return () => {
      document.body.style.paddingTop = "";
      document.body.classList.remove("has-admin-bar");
    };
  }, [isAdmin]);

  const login = useCallback(async (username, password) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Login failed");
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem("admin_token", data.token);
    return data;
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST", headers: authHeader }).catch(() => {});
    setToken(null);
    setUser(null);
    setIsEditing(false);
    setPendingChanges({});
    setIsDirty(false);
    localStorage.removeItem("admin_token");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const startEditing = useCallback(() => setIsEditing(true), []);
  const stopEditing = useCallback(() => {
    setIsEditing(false);
    setPendingChanges({});
    setIsDirty(false);
  }, []);

  const updateField = useCallback((path, value) => {
    setPendingChanges((prev) => setByPath(prev, path, value));
    setIsDirty(true);
  }, []);

  const discardChanges = useCallback(() => {
    setPendingChanges({});
    setIsDirty(false);
  }, []);

  const saveChanges = useCallback(async () => {
    const merged = deepMerge(content, pendingChanges);
    const res = await fetch("/api/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...authHeader },
      body: JSON.stringify(merged),
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "Save failed");
    }
    const saved = await res.json();
    setContent(saved);
    setPendingChanges({});
    setIsDirty(false);
    return saved;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, pendingChanges, token]);

  const getField = useCallback((path) => {
    // Check pendingChanges first, then fall back to content
    const pending = getByPath(pendingChanges, path);
    if (pending !== undefined) return pending;
    return getByPath(content, path);
  }, [content, pendingChanges]);

  const value = {
    token,
    user,
    isAdmin,
    isEditing,
    content,
    pendingChanges,
    isDirty,
    isLoading,
    authHeader,
    login,
    logout,
    startEditing,
    stopEditing,
    updateField,
    discardChanges,
    saveChanges,
    getField,
  };

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider");
  return ctx;
}

export default AdminContext;
