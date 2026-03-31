import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useLenis } from "./hooks/useLenis";
import Navbar from "./components/navigation/Navbar";
import Footer from "./components/ui/Footer";
import Cursor from "./components/ui/Cursor";
import PageTransition from "./components/ui/PageTransition";
import DepthBg from "./components/webgl/DepthBg";
import Home from "./pages/Home";
import VideoTest from "./pages/VideoTest";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Studio from "./pages/Studio";
import Approach from "./pages/Approach";
import Contact from "./pages/Contact";
import { AdminProvider } from "./admin/AdminContext";
import AdminBar from "./admin/AdminBar";
import AdminRouter from "./admin/AdminRouter";
import "./styles/globals.css";

const ADMIN_PATHS = ["/admin", "/admin/dashboard", "/admin/users"];

function AppInner() {
  const { pathname } = useLocation();
  const isHome      = pathname === "/";
  const isTest      = pathname === "/test";
  const isAdminPage = ADMIN_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
  useLenis();

  if (isAdminPage) {
    return <AdminRouter />;
  }

  return (
    <>
      <AdminBar />
      <Cursor />
      <Navbar />

      {isTest ? (
        <VideoTest />
      ) : isHome ? (
        <Home />
      ) : (
        <>
          <DepthBg src="/videos/hub.mp4" />
          <PageTransition>
            <Routes>
              <Route path="/projects"         element={<Projects />} />
              <Route path="/projects/:slug"   element={<ProjectDetail />} />
              <Route path="/studio"           element={<Studio />} />
              <Route path="/approach"         element={<Approach />} />
              <Route path="/contact"          element={<Contact />} />
            </Routes>
          </PageTransition>
          <Footer />
        </>
      )}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AdminProvider>
        <AppInner />
      </AdminProvider>
    </BrowserRouter>
  );
}
