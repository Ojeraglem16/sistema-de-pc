import { Gamepad2, Cpu, Shield, Zap, ChevronRight, Star, Users, Settings2, Brain, Radio, Palette, Code2, Briefcase } from "lucide-react";

interface LandingPageProps {
  onGetStarted: () => void;
}

const FEATURES = [
  { icon: Cpu, title: "Patrón Builder", desc: "Arquitectura basada en el patrón creacional Builder para construcción paso a paso de configuraciones", color: "var(--neon-cyan)" },
  { icon: Shield, title: "Validación ISO 25000", desc: "Compatibilidad entre componentes validada en tiempo real según estándares de calidad de software", color: "var(--neon-green)" },
  { icon: Zap, title: "Precio Dinámico", desc: "Cálculo automático del precio total mientras configuras tu PC, con comparativas en tiempo real", color: "var(--neon-orange)" },
  { icon: Settings2, title: "Panel Admin", desc: "Gestión completa de componentes, usuarios y estadísticas con dashboards avanzados", color: "var(--neon-purple)" },
];

const TIPOS = [
  { icon: Gamepad2, nombre: "PC Gamer", color: "#00d4ff" },
  { icon: Briefcase, nombre: "PC Oficina", color: "#22c55e" },
  { icon: Radio, nombre: "Streaming", color: "#a855f7" },
  { icon: Palette, nombre: "Diseño Gráfico", color: "#f59e0b" },
  { icon: Code2, nombre: "Programación", color: "#06b6d4" },
  { icon: Brain, nombre: "IA & ML", color: "#ec4899" },
];

const STATS = [
  { valor: "7+", label: "Tipos de PC" },
  { valor: "50+", label: "Componentes" },
  { valor: "ISO 25000", label: "Calidad" },
  { valor: "100%", label: "Compatibilidad" },
];

export default function LandingPage({ onGetStarted }: LandingPageProps) {
  return (
    <div style={{ fontFamily: "'Exo 2', 'Inter', sans-serif", background: "var(--background)", color: "var(--foreground)", minHeight: "100vh" }}>
      {/* Header */}
      <header style={{ borderBottom: "1px solid var(--border)", background: "rgba(13,17,23,0.95)", backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 50, padding: "0 2rem" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: "linear-gradient(135deg, var(--neon-cyan), var(--neon-purple))", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Gamepad2 size={20} color="#07080f" strokeWidth={2.5} />
            </div>
            <div>
              <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "1.1rem", color: "var(--neon-cyan)", letterSpacing: 1 }}>SICOP-GAMER</div>
              <div style={{ fontSize: "0.65rem", color: "var(--muted-foreground)", letterSpacing: 2 }}>SISTEMA INTELIGENTE DE CONFIGURACIÓN</div>
            </div>
          </div>
          <button
            onClick={onGetStarted}
            style={{ background: "var(--neon-cyan)", color: "#07080f", border: "none", padding: "8px 20px", borderRadius: 8, fontWeight: 700, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontSize: "0.95rem", letterSpacing: 1 }}
          >
            INICIAR SESIÓN
          </button>
        </div>
      </header>

      {/* Hero */}
      <section style={{ position: "relative", overflow: "hidden", padding: "6rem 2rem 4rem" }}>
        {/* Background glows */}
        <div style={{ position: "absolute", top: "10%", left: "20%", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(0,212,255,0.08) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", top: "30%", right: "15%", width: 300, height: 300, borderRadius: "50%", background: "radial-gradient(circle, rgba(168,85,247,0.08) 0%, transparent 70%)", pointerEvents: "none" }} />

        <div style={{ maxWidth: 1280, margin: "0 auto", textAlign: "center", position: "relative" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(0,212,255,0.1)", border: "1px solid rgba(0,212,255,0.3)", borderRadius: 20, padding: "4px 14px", marginBottom: 24, fontSize: "0.8rem", color: "var(--neon-cyan)", letterSpacing: 2 }}>
            <Star size={12} fill="currentColor" />
            PATRÓN DE DISEÑO BUILDER • ISO/IEC 25000
          </div>

          <h1 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "clamp(2.5rem, 6vw, 5rem)", fontWeight: 700, lineHeight: 1.1, marginBottom: 20 }}>
            <span style={{ color: "var(--foreground)" }}>Construye tu </span>
            <span style={{ background: "linear-gradient(135deg, var(--neon-cyan), var(--neon-purple))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>PC Perfecta</span>
            <br />
            <span style={{ color: "var(--foreground)" }}>con Inteligencia</span>
          </h1>

          <p style={{ fontSize: "clamp(1rem, 2vw, 1.2rem)", color: "var(--muted-foreground)", maxWidth: 600, margin: "0 auto 2.5rem", lineHeight: 1.7 }}>
            Sistema inteligente que implementa el patrón Builder para configurar PCs compatibles paso a paso.
            Valida compatibilidad en tiempo real y guarda tus configuraciones.
          </p>

          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button
              onClick={onGetStarted}
              style={{ background: "linear-gradient(135deg, var(--neon-cyan), #0099cc)", color: "#07080f", border: "none", padding: "14px 32px", borderRadius: 10, fontWeight: 700, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontSize: "1.05rem", letterSpacing: 1, display: "flex", alignItems: "center", gap: 8 }}
            >
              EMPEZAR AHORA <ChevronRight size={18} />
            </button>
            <button
              onClick={onGetStarted}
              style={{ background: "transparent", color: "var(--neon-cyan)", border: "1px solid rgba(0,212,255,0.4)", padding: "14px 32px", borderRadius: 10, fontWeight: 600, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontSize: "1.05rem", letterSpacing: 1 }}
            >
              VER DEMO
            </button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section style={{ padding: "2rem", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", background: "rgba(13,17,23,0.6)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 24, textAlign: "center" }}>
          {STATS.map((s) => (
            <div key={s.label}>
              <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "2rem", fontWeight: 700, color: "var(--neon-cyan)" }}>{s.valor}</div>
              <div style={{ fontSize: "0.85rem", color: "var(--muted-foreground)" }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Tipos de PC */}
      <section style={{ padding: "4rem 2rem" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "2rem", fontWeight: 700, textAlign: "center", marginBottom: 8 }}>7 Tipos de Configuración</h2>
          <p style={{ color: "var(--muted-foreground)", textAlign: "center", marginBottom: 2.5 + "rem" }}>Un Builder concreto especializado para cada propósito</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 16 }}>
            {TIPOS.map((t) => {
              const Icon = t.icon;
              return (
                <div
                  key={t.nombre}
                  style={{ background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 12, padding: 20, textAlign: "center", cursor: "pointer", transition: "all 0.2s" }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLDivElement).style.borderColor = t.color;
                    (e.currentTarget as HTMLDivElement).style.boxShadow = `0 0 20px ${t.color}20`;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)";
                    (e.currentTarget as HTMLDivElement).style.boxShadow = "none";
                  }}
                >
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: `${t.color}20`, border: `1px solid ${t.color}40`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                    <Icon size={24} color={t.color} />
                  </div>
                  <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{t.nombre}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: "4rem 2rem", background: "rgba(13,17,23,0.5)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto" }}>
          <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "2rem", fontWeight: 700, textAlign: "center", marginBottom: 8 }}>Características del Sistema</h2>
          <p style={{ color: "var(--muted-foreground)", textAlign: "center", marginBottom: "2.5rem" }}>Arquitectura de software orientada a calidad</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} style={{ background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 12, padding: 24 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: `${f.color}15`, border: `1px solid ${f.color}30`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
                    <Icon size={24} color={f.color} />
                  </div>
                  <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "1.1rem", marginBottom: 8, color: f.color }}>{f.title}</h3>
                  <p style={{ color: "var(--muted-foreground)", fontSize: "0.9rem", lineHeight: 1.6 }}>{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: "4rem 2rem", textAlign: "center" }}>
        <div style={{ maxWidth: 600, margin: "0 auto" }}>
          <Users size={40} color="var(--neon-cyan)" style={{ margin: "0 auto 1rem" }} />
          <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "2.2rem", fontWeight: 700, marginBottom: 12 }}>¿Listo para construir tu PC ideal?</h2>
          <p style={{ color: "var(--muted-foreground)", marginBottom: "2rem", lineHeight: 1.6 }}>
            Regístrate gratis y accede al constructor inteligente de PCs. El primer usuario registrado obtiene permisos de administrador.
          </p>
          <button
            onClick={onGetStarted}
            style={{ background: "linear-gradient(135deg, var(--neon-cyan), var(--neon-purple))", color: "#fff", border: "none", padding: "16px 40px", borderRadius: 10, fontWeight: 700, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontSize: "1.1rem", letterSpacing: 1 }}
          >
            CREAR CUENTA GRATIS
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: "1px solid var(--border)", padding: "1.5rem 2rem", textAlign: "center", color: "var(--muted-foreground)", fontSize: "0.85rem" }}>
        <span style={{ fontFamily: "'Rajdhani', sans-serif", color: "var(--neon-cyan)", fontWeight: 600 }}>SICOP-GAMER</span>
        {" "} — Sistema Inteligente de Configuración de PCs Gamer | Patrón Builder | ISO/IEC 25000
      </footer>
    </div>
  );
}
