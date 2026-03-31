import { Routes, Route, Navigate } from "react-router-dom";
import { useAdmin } from "./AdminContext";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";

function ProtectedRoute({ children }) {
  const { isAdmin } = useAdmin();
  if (!isAdmin) return <Navigate to="/admin" replace />;
  return children;
}

export default function AdminRouter() {
  return (
    <Routes>
      <Route path="/admin" element={<AdminLogin />} />
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute>
            <AdminUsers />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
