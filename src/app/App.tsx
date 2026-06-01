// MARKER-MAKE-KIT-INVOKED
import { useState, useEffect } from "react";
import { Toaster } from "sonner";
import { Gamepad2, Cpu, BookMarked, Shield, LogOut, Menu, X, Loader2 } from "lucide-react";
import { AuthProvider, useAuth } from "./components/AuthContext";
import LandingPage from "./components/LandingPage";
import AuthPage from "./components/AuthPage";
import PCBuilderWizard from "./components/PCBuilderWizard";
import MyConfigurations from "./components/MyConfigurations";
import AdminPanel from "./components/AdminPanel";

type Page = "landing" | "auth" | "builder" | "configs" | "admin";

function AppContent() {
  const { user, loading, logout, isAdmin } = useAuth();
  const [page, setPage] = useState<Page>("landing");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (user && page === "landing") setPage("builder");
      if (user && page === "auth") setPage("builder");
    }
  }, [user, loading]);

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: "#07080f", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
        <div style={{ width: 56, height: 56, borderRadius: 14, background: "linear-gradient(135deg, #00d4ff, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Gamepad2 size={30} color="#07080f" strokeWidth={2.5} />
        </div>
        <Loader2 size={28} color="#00d4ff" style={{ animation: "spin 1s linear infinite" }} />
        <p style={{ color: "#64748b", fontFamily: "'Rajdhani', sans-serif", letterSpacing: 2, fontSize: "0.85rem" }}>CARGANDO SICOP-GAMER...</p>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!user) {
    if (page === "auth") return <AuthPage onSuccess={() => setPage("builder")} onBack={() => setPage("landing")} />;
    return <LandingPage onGetStarted={() => setPage("auth")} />;
  }

  const NAV_ITEMS = [
    { id: "builder" as Page, label: "Configurador", icon: Cpu },
    { id: "configs" as Page, label: "Mis Builds", icon: BookMarked },
    ...(isAdmin ? [{ id: "admin" as Page, label: "Administración", icon: Shield }] : []),
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#07080f", fontFamily: "'Exo 2', 'Inter', sans-serif" }}>
      {/* Navigation */}
      <header style={{ borderBottom: "1px solid rgba(0,212,255,0.12)", background: "rgba(13,17,23,0.97)", backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 1.5rem", display: "flex", alignItems: "center", height: 60, gap: 16 }}>
          {/* Logo */}
          <button onClick={() => setPage("builder")} style={{ display: "flex", alignItems: "center", gap: 10, background: "none", border: "none", cursor: "pointer", padding: 0 }}>
            <div style={{ width: 34, height: 34, borderRadius: 8, background: "linear-gradient(135deg, #00d4ff, #a855f7)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Gamepad2 size={18} color="#07080f" strokeWidth={2.5} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
              <span style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "1rem", color: "#00d4ff", letterSpacing: 1 }}>SICOP-GAMER</span>
              <span style={{ fontSize: "0.55rem", color: "#64748b", letterSpacing: 2 }}>BUILDER PATTERN</span>
            </div>
          </button>

          {/* Desktop nav */}
          <nav style={{ display: "flex", gap: 4, marginLeft: 8 }} className="desktop-nav">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = page === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setPage(item.id)}
                  style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 8, border: "none", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: "0.88rem", letterSpacing: 0.5, transition: "all 0.15s",
                    background: isActive ? "rgba(0,212,255,0.12)" : "transparent",
                    color: isActive ? "#00d4ff" : "#94a3b8",
                    borderBottom: isActive ? "2px solid #00d4ff" : "2px solid transparent",
                  }}
                >
                  <Icon size={15} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
            {/* User info */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(0,212,255,0.06)", border: "1px solid rgba(0,212,255,0.12)", borderRadius: 8, padding: "5px 12px" }} className="user-info">
              <div style={{ width: 26, height: 26, borderRadius: "50%", background: isAdmin ? "linear-gradient(135deg, #00d4ff, #a855f7)" : "rgba(100,116,139,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem", fontWeight: 700, color: isAdmin ? "#07080f" : "#94a3b8" }}>
                {(user.nombre?.charAt(0) ?? user.email.charAt(0)).toUpperCase()}
              </div>
              <div style={{ lineHeight: 1 }}>
                <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "#e2e8f0", maxWidth: 120, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.nombre}</div>
                {isAdmin && <div style={{ fontSize: "0.62rem", color: "#00d4ff", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: 1 }}>ADMIN</div>}
              </div>
            </div>

            <button onClick={logout} title="Cerrar sesión" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", color: "#f87171", padding: "7px", borderRadius: 8, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <LogOut size={15} />
            </button>

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              style={{ background: "none", border: "1px solid var(--border)", borderRadius: 8, padding: "6px", cursor: "pointer", color: "#94a3b8", display: "none" }}
              className="mobile-menu-btn"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {menuOpen && (
          <div style={{ borderTop: "1px solid rgba(0,212,255,0.08)", padding: "10px 1.5rem", background: "rgba(13,17,23,0.98)", display: "none" }} className="mobile-nav">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.id} onClick={() => { setPage(item.id); setMenuOpen(false); }} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 8, border: "none", cursor: "pointer", textAlign: "left", marginBottom: 4,
                  background: page === item.id ? "rgba(0,212,255,0.1)" : "transparent",
                  color: page === item.id ? "#00d4ff" : "#94a3b8",
                  fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: "0.95rem" }}>
                  <Icon size={18} /> {item.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main>
        {page === "builder" && <PCBuilderWizard onViewConfigs={() => setPage("configs")} />}
        {page === "configs" && <MyConfigurations onNewBuild={() => setPage("builder")} />}
        {page === "admin" && isAdmin && <AdminPanel />}
        {page === "admin" && !isAdmin && (
          <div style={{ maxWidth: 400, margin: "4rem auto", textAlign: "center", padding: "2rem" }}>
            <Shield size={48} color="#f87171" style={{ margin: "0 auto 16px" }} />
            <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "1.4rem", fontWeight: 700, marginBottom: 8, color: "#f87171" }}>Acceso Restringido</h2>
            <p style={{ color: "#64748b" }}>No tienes permisos de administrador para acceder a esta sección.</p>
          </div>
        )}
      </main>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @media (max-width: 768px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: flex !important; }
          .mobile-nav { display: block !important; }
          .user-info { display: none !important; }
        }
      `}</style>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: "#0d1117", border: "1px solid rgba(0,212,255,0.2)", color: "#e2e8f0" },
        }}
      />
      <AppContent />
    </AuthProvider>
  );
}
