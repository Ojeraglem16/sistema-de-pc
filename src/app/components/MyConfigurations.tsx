import { useState, useEffect } from "react";
import { Trash2, Loader2, Cpu, HardDrive, Layers, MonitorPlay, Zap, Box, Thermometer, CircuitBoard, DollarSign, Calendar, CheckCircle2, AlertCircle, Gamepad2, Briefcase, Radio, Palette, Code2, Brain } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "./AuthContext";
import { type TipoComponente, NOMBRE_TIPOS } from "./builder/BuilderPattern";

const TIPO_ICONS: Record<TipoComponente, React.ElementType> = {
  cpu: Cpu, gpu: MonitorPlay, ram: Layers, motherboard: CircuitBoard,
  almacenamiento: HardDrive, fuente: Zap, gabinete: Box, refrigeracion: Thermometer,
};

const PROPÓSITO_ICONS: Record<string, React.ElementType> = {
  gaming: Gamepad2, oficina: Briefcase, streaming: Radio,
  diseno: Palette, programacion: Code2, ia: Brain, renderizado: Cpu,
};

const PROPÓSITO_COLORES: Record<string, string> = {
  gaming: "#00d4ff", oficina: "#22c55e", streaming: "#a855f7",
  diseno: "#f59e0b", programacion: "#06b6d4", ia: "#ec4899", renderizado: "#f97316",
};

const PROPÓSITO_NOMBRES: Record<string, string> = {
  gaming: "PC Gamer", oficina: "PC Oficina", streaming: "PC Streaming",
  diseno: "Diseño Gráfico", programacion: "Programación", ia: "IA & Machine Learning", renderizado: "Renderizado 3D",
};

interface Config {
  id: string;
  nombre: string;
  tipo: string;
  precioTotal: number;
  compatible: boolean;
  fechaCreacion: string;
  componentesDetalle?: Partial<Record<TipoComponente, { nombre: string; precio: number }>>;
}

export default function MyConfigurations({ onNewBuild }: { onNewBuild: () => void }) {
  const { apiRequest } = useAuth();
  const [configs, setConfigs] = useState<Config[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const loadConfigs = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/configurations");
      if (res.ok) {
        const data = await res.json();
        setConfigs(data.sort((a: Config, b: Config) => new Date(b.fechaCreacion).getTime() - new Date(a.fechaCreacion).getTime()));
      }
    } catch (err) {
      toast.error("Error al cargar configuraciones");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadConfigs(); }, []);

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      const res = await apiRequest(`/configurations/${id}`, { method: "DELETE" });
      if (res.ok) {
        setConfigs((prev) => prev.filter((c) => c.id !== id));
        toast.success("Configuración eliminada");
      } else {
        toast.error("Error al eliminar");
      }
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "50vh", gap: 16 }}>
        <Loader2 size={40} color="var(--neon-cyan)" style={{ animation: "spin 1s linear infinite" }} />
        <p style={{ color: "var(--muted-foreground)" }}>Cargando configuraciones...</p>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "2rem 1rem", fontFamily: "'Exo 2', 'Inter', sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "1.8rem", fontWeight: 700, marginBottom: 4 }}>
            Mis Configuraciones
          </h1>
          <p style={{ color: "var(--muted-foreground)", fontSize: "0.9rem" }}>
            {configs.length} configuración{configs.length !== 1 ? "es" : ""} guardada{configs.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={onNewBuild}
          style={{ background: "linear-gradient(135deg, var(--neon-cyan), var(--neon-purple))", color: "#fff", border: "none", padding: "10px 22px", borderRadius: 10, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "0.95rem", letterSpacing: 1 }}
        >
          + NUEVA CONFIGURACIÓN
        </button>
      </div>

      {configs.length === 0 ? (
        <div style={{ textAlign: "center", padding: "4rem 2rem", background: "var(--surface-1)", border: "1px dashed var(--border)", borderRadius: 16 }}>
          <Gamepad2 size={48} color="var(--muted-foreground)" style={{ margin: "0 auto 16px" }} />
          <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "1.3rem", fontWeight: 700, marginBottom: 8 }}>Sin configuraciones aún</h3>
          <p style={{ color: "var(--muted-foreground)", marginBottom: 20 }}>Construye tu primera PC usando el configurador</p>
          <button
            onClick={onNewBuild}
            style={{ background: "var(--neon-cyan)", color: "#07080f", border: "none", padding: "10px 24px", borderRadius: 10, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700 }}
          >
            CONSTRUIR PC
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {configs.map((cfg) => {
            const Icon = PROPÓSITO_ICONS[cfg.tipo] ?? Cpu;
            const color = PROPÓSITO_COLORES[cfg.tipo] ?? "var(--neon-cyan)";
            const isOpen = expanded === cfg.id;

            return (
              <div
                key={cfg.id}
                style={{ background: "var(--surface-1)", border: `1px solid ${isOpen ? "rgba(0,212,255,0.3)" : "var(--border)"}`, borderRadius: 14, overflow: "hidden", transition: "border-color 0.2s" }}
              >
                <div
                  style={{ padding: "16px 20px", cursor: "pointer", display: "flex", alignItems: "center", gap: 14 }}
                  onClick={() => setExpanded(isOpen ? null : cfg.id)}
                >
                  <div style={{ width: 44, height: 44, borderRadius: 10, background: `${color}18`, border: `1px solid ${color}40`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={22} color={color} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span style={{ fontWeight: 700, fontSize: "1rem" }}>{cfg.nombre}</span>
                      <span style={{ fontSize: "0.72rem", background: `${color}18`, color, border: `1px solid ${color}30`, borderRadius: 6, padding: "2px 8px", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, letterSpacing: 0.5 }}>
                        {PROPÓSITO_NOMBRES[cfg.tipo] ?? cfg.tipo}
                      </span>
                      {cfg.compatible ? (
                        <span style={{ fontSize: "0.7rem", color: "var(--neon-green)", display: "flex", alignItems: "center", gap: 3 }}>
                          <CheckCircle2 size={12} /> Compatible
                        </span>
                      ) : (
                        <span style={{ fontSize: "0.7rem", color: "#f87171", display: "flex", alignItems: "center", gap: 3 }}>
                          <AlertCircle size={12} /> Incompatible
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 4 }}>
                      <span style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "1.1rem", color: "var(--neon-cyan)" }}>
                        ${(cfg.precioTotal ?? 0).toLocaleString("en-US")} USD
                      </span>
                      <span style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", display: "flex", alignItems: "center", gap: 4 }}>
                        <Calendar size={12} />
                        {new Date(cfg.fechaCreacion).toLocaleDateString("es-ES")}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(cfg.id); }}
                    disabled={deleting === cfg.id}
                    style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171", padding: "8px", borderRadius: 8, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.15s" }}
                    title="Eliminar configuración"
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(239,68,68,0.2)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(239,68,68,0.1)")}
                  >
                    {deleting === cfg.id ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <Trash2 size={16} />}
                  </button>
                </div>

                {isOpen && cfg.componentesDetalle && (
                  <div style={{ borderTop: "1px solid var(--border)", padding: "16px 20px", background: "rgba(0,0,0,0.2)" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 10 }}>
                      {(Object.entries(cfg.componentesDetalle) as [TipoComponente, { nombre: string; precio: number }][]).map(([tipo, comp]) => {
                        if (!comp) return null;
                        const CIcon = TIPO_ICONS[tipo];
                        return (
                          <div key={tipo} style={{ display: "flex", gap: 10, alignItems: "center", background: "var(--surface-2)", borderRadius: 8, padding: "10px 12px" }}>
                            <CIcon size={16} color="var(--neon-cyan)" style={{ flexShrink: 0 }} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: "0.7rem", color: "var(--muted-foreground)" }}>{NOMBRE_TIPOS[tipo]}</div>
                              <div style={{ fontSize: "0.8rem", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{comp.nombre}</div>
                            </div>
                            <span style={{ fontSize: "0.8rem", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, color: comp.precio === 0 ? "var(--neon-green)" : "var(--neon-cyan)", flexShrink: 0 }}>
                              {comp.precio === 0 ? "Inc." : `$${comp.precio}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8 }}>
                      <DollarSign size={16} color="var(--neon-cyan)" />
                      <span style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "1.2rem", color: "var(--neon-cyan)" }}>
                        Total: ${(cfg.precioTotal ?? 0).toLocaleString("en-US")} USD
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
