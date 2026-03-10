import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useLenis } from "./hooks/useLenis";
import Navbar from "./components/navigation/Navbar";
import Footer from "./components/ui/Footer";
import Cursor from "./components/ui/Cursor";
import PageTransition from "./components/ui/PageTransition";
import Home from "./pages/Home";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Studio from "./pages/Studio";
import Approach from "./pages/Approach";
import Contact from "./pages/Contact";
import "./styles/globals.css";

function AppInner() {
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  useLenis();

  return (
    <>
      <Cursor />
      <Navbar />

      {isHome ? (
        <Home />
      ) : (
        <>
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
      <AppInner />
    </BrowserRouter>
  );
}
