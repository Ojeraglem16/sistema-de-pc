import { useState } from "react";
import { Gamepad2, Eye, EyeOff, User, Mail, Lock, AlertCircle, Loader2 } from "lucide-react";
import { useAuth } from "./AuthContext";

interface AuthPageProps {
  onSuccess: () => void;
  onBack: () => void;
}

export default function AuthPage({ onSuccess, onBack }: AuthPageProps) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({ nombre: "", email: "", password: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      let result;
      if (mode === "login") {
        result = await login(form.email, form.password);
      } else {
        if (!form.nombre.trim()) { setError("El nombre es requerido"); setLoading(false); return; }
        if (form.password.length < 6) { setError("La contraseña debe tener al menos 6 caracteres"); setLoading(false); return; }
        result = await register(form.nombre, form.email, form.password);
      }
      if (result.error) { setError(result.error); } else { onSuccess(); }
    } finally {
      setLoading(false);
    }
  };

  const inp = (icon: React.ReactNode, type: string, placeholder: string, field: "nombre" | "email" | "password", extra?: React.ReactNode) => (
    <div style={{ position: "relative", marginBottom: 16 }}>
      <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--muted-foreground)", zIndex: 1 }}>{icon}</div>
      <input
        type={type}
        placeholder={placeholder}
        value={form[field]}
        onChange={(e) => setForm((p) => ({ ...p, [field]: e.target.value }))}
        required
        style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 44px", color: "var(--foreground)", fontSize: "0.95rem", outline: "none", boxSizing: "border-box", fontFamily: "inherit" }}
        onFocus={(e) => (e.target.style.borderColor = "var(--neon-cyan)")}
        onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
      />
      {extra && <div style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)" }}>{extra}</div>}
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "var(--background)", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem", fontFamily: "'Exo 2', 'Inter', sans-serif", position: "relative", overflow: "hidden" }}>
      {/* Background glows */}
      <div style={{ position: "absolute", top: "20%", left: "10%", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(0,212,255,0.06) 0%, transparent 70%)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "10%", right: "10%", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(168,85,247,0.06) 0%, transparent 70%)", pointerEvents: "none" }} />

      <div style={{ width: "100%", maxWidth: 440, position: "relative" }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <button onClick={onBack} style={{ background: "none", border: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: "linear-gradient(135deg, var(--neon-cyan), var(--neon-purple))", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Gamepad2 size={24} color="#07080f" strokeWidth={2.5} />
            </div>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "1.3rem", color: "var(--neon-cyan)", letterSpacing: 2 }}>SICOP-GAMER</div>
              <div style={{ fontSize: "0.65rem", color: "var(--muted-foreground)", letterSpacing: 2 }}>SISTEMA DE CONFIGURACIÓN</div>
            </div>
          </button>
        </div>

        {/* Card */}
        <div style={{ background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 16, padding: "2rem", boxShadow: "0 0 40px rgba(0,212,255,0.05)" }}>
          {/* Tabs */}
          <div style={{ display: "flex", background: "var(--surface-2)", borderRadius: 10, padding: 4, marginBottom: 24, gap: 4 }}>
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setError(""); }}
                style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: "none", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: "0.95rem", letterSpacing: 1, transition: "all 0.2s",
                  background: mode === m ? "var(--neon-cyan)" : "transparent",
                  color: mode === m ? "#07080f" : "var(--muted-foreground)" }}
              >
                {m === "login" ? "INICIAR SESIÓN" : "REGISTRARSE"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            {mode === "register" && inp(<User size={16} />, "text", "Tu nombre completo", "nombre")}
            {inp(<Mail size={16} />, "email", "correo@ejemplo.com", "email")}
            {inp(
              <Lock size={16} />, showPass ? "text" : "password", "Contraseña (mín. 6 caracteres)", "password",
              <button type="button" onClick={() => setShowPass((p) => !p)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted-foreground)", padding: 0, display: "flex" }}>
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            )}

            {error && (
              <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, padding: "10px 14px", marginBottom: 16, display: "flex", alignItems: "center", gap: 8, color: "#f87171", fontSize: "0.85rem" }}>
                <AlertCircle size={16} /> {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{ width: "100%", background: loading ? "var(--surface-3)" : "linear-gradient(135deg, var(--neon-cyan), #0099cc)", color: loading ? "var(--muted-foreground)" : "#07080f", border: "none", padding: "13px", borderRadius: 10, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", fontFamily: "'Rajdhani', sans-serif", fontSize: "1rem", letterSpacing: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
            >
              {loading ? <><Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} /> PROCESANDO...</> : mode === "login" ? "ENTRAR AL SISTEMA" : "CREAR CUENTA"}
            </button>
          </form>

          {mode === "register" && (
            <p style={{ marginTop: 16, fontSize: "0.8rem", color: "var(--muted-foreground)", textAlign: "center", lineHeight: 1.5 }}>
              El primer usuario registrado obtiene permisos de <span style={{ color: "var(--neon-cyan)" }}>Administrador</span>
            </p>
          )}
        </div>

        <p style={{ textAlign: "center", marginTop: 16, fontSize: "0.85rem", color: "var(--muted-foreground)" }}>
          Patrón Builder • ISO/IEC 25000 • Sistema de Calidad de Software
        </p>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
