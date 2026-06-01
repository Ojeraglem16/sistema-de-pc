import { useState, useEffect } from "react";
import { Users, Package, Settings, BarChart3, Loader2, Trash2, Edit3, Plus, X, Check, AlertCircle, RefreshCw, Shield, User } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { toast } from "sonner";
import { useAuth } from "./AuthContext";
import { type TipoComponente, NOMBRE_TIPOS } from "./builder/BuilderPattern";

const TABS = [
  { id: "stats", label: "Dashboard", icon: BarChart3 },
  { id: "components", label: "Componentes", icon: Package },
  { id: "users", label: "Usuarios", icon: Users },
  { id: "configs", label: "Configuraciones", icon: Settings },
] as const;

type TabId = typeof TABS[number]["id"];

const CHART_COLORS = ["#00d4ff", "#a855f7", "#22c55e", "#f59e0b", "#ec4899", "#f97316", "#06b6d4", "#64748b"];
const TIPO_COMP_OPCIONES: TipoComponente[] = ["cpu", "gpu", "ram", "motherboard", "almacenamiento", "fuente", "gabinete", "refrigeracion"];
const PROPÓSITO_OPCIONES = ["gaming", "oficina", "streaming", "diseno", "programacion", "ia", "renderizado"];

function StatCard({ label, value, color, icon: Icon }: { label: string; value: string | number; color: string; icon: React.ElementType }) {
  return (
    <div style={{ background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 12, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <div style={{ fontSize: "0.85rem", color: "var(--muted-foreground)" }}>{label}</div>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: `${color}18`, border: `1px solid ${color}30`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={18} color={color} />
        </div>
      </div>
      <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "2rem", fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

export default function AdminPanel() {
  const { apiRequest } = useAuth();
  const [tab, setTab] = useState<TabId>("stats");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [components, setComponents] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [configs, setConfigs] = useState<any[]>([]);
  const [editComp, setEditComp] = useState<any | null>(null);
  const [showCompModal, setShowCompModal] = useState(false);
  const [reseeding, setReseeding] = useState(false);

  const emptyComp = { nombre: "", marca: "", tipo: "cpu" as TipoComponente, precio: 0, stock: 10, propositos: ["gaming"], especificaciones: {}, compatibilidad: {} };

  const load = async () => {
    setLoading(true);
    try {
      if (tab === "stats") {
        const r = await apiRequest("/admin/stats");
        if (r.ok) setStats(await r.json());
      } else if (tab === "components") {
        const r = await apiRequest("/components");
        if (r.ok) setComponents(await r.json());
      } else if (tab === "users") {
        const r = await apiRequest("/admin/users");
        if (r.ok) setUsers(await r.json());
      } else if (tab === "configs") {
        const r = await apiRequest("/admin/configurations");
        if (r.ok) setConfigs(await r.json());
      }
    } catch (err) {
      toast.error("Error al cargar datos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [tab]);

  const handleDeleteComp = async (id: string) => {
    if (!confirm("¿Eliminar este componente?")) return;
    const res = await apiRequest(`/components/${id}`, { method: "DELETE" });
    if (res.ok) {
      setComponents((p) => p.filter((c) => c.id !== id));
      toast.success("Componente eliminado");
    } else toast.error("Error al eliminar");
  };

  const handleSaveComp = async () => {
    if (!editComp?.nombre || !editComp?.marca) { toast.error("Nombre y marca son requeridos"); return; }
    const isNew = !editComp.id;
    const res = await apiRequest(isNew ? "/components" : `/components/${editComp.id}`, {
      method: isNew ? "POST" : "PUT",
      body: JSON.stringify({ ...editComp, precio: Number(editComp.precio), stock: Number(editComp.stock) }),
    });
    if (res.ok) {
      const saved = await res.json();
      if (isNew) setComponents((p) => [saved, ...p]);
      else setComponents((p) => p.map((c) => c.id === saved.id ? saved : c));
      setShowCompModal(false);
      setEditComp(null);
      toast.success(isNew ? "Componente creado" : "Componente actualizado");
    } else {
      const err = await res.json();
      toast.error(err.error || "Error al guardar");
    }
  };

  const handleRoleChange = async (userId: string, role: string) => {
    const res = await apiRequest(`/admin/users/${userId}/role`, { method: "PUT", body: JSON.stringify({ role }) });
    if (res.ok) {
      setUsers((p) => p.map((u) => u.id === userId ? { ...u, role } : u));
      toast.success("Rol actualizado");
    } else toast.error("Error al actualizar rol");
  };

  const handleReseed = async () => {
    setReseeding(true);
    try {
      const res = await apiRequest("/admin/reseed", { method: "POST" });
      if (res.ok) { toast.success("Componentes actualizados"); load(); }
      else toast.error("Error al actualizar");
    } finally { setReseeding(false); }
  };

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "2rem 1rem", fontFamily: "'Exo 2', 'Inter', sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "1.8rem", fontWeight: 700, marginBottom: 4, color: "var(--neon-cyan)" }}>Panel de Administración</h1>
          <p style={{ color: "var(--muted-foreground)", fontSize: "0.9rem" }}>Gestión de componentes, usuarios y estadísticas SICOP-GAMER</p>
        </div>
        <button onClick={load} style={{ background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--muted-foreground)", padding: "8px 14px", borderRadius: 8, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: "0.85rem" }}>
          <RefreshCw size={14} /> Actualizar
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, background: "var(--surface-1)", borderRadius: 10, padding: 4, marginBottom: 24, border: "1px solid var(--border)", flexWrap: "wrap" }}>
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, minWidth: 100, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "8px 12px", borderRadius: 8, border: "none", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: "0.9rem", transition: "all 0.15s",
              background: tab === t.id ? "var(--neon-cyan)" : "transparent",
              color: tab === t.id ? "#07080f" : "var(--muted-foreground)" }}>
              <Icon size={16} /> {t.label}
            </button>
          );
        })}
      </div>

      {loading && (
        <div style={{ display: "flex", justifyContent: "center", padding: "3rem" }}>
          <Loader2 size={32} color="var(--neon-cyan)" style={{ animation: "spin 1s linear infinite" }} />
        </div>
      )}

      {/* DASHBOARD */}
      {!loading && tab === "stats" && stats && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16, marginBottom: 24 }}>
            <StatCard label="Total Usuarios" value={stats.totalUsuarios} color="var(--neon-cyan)" icon={Users} />
            <StatCard label="Configuraciones" value={stats.totalConfiguraciones} color="var(--neon-purple)" icon={Settings} />
            <StatCard label="Componentes" value={stats.totalComponentes} color="var(--neon-green)" icon={Package} />
            <StatCard label="Valor Configurado" value={`$${(stats.valorTotalConfigurado || 0).toLocaleString("en-US")}`} color="var(--neon-orange)" icon={BarChart3} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20 }}>
            {Object.keys(stats.configuracionesPorTipo || {}).length > 0 && (
              <div style={{ background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 12, padding: 20 }}>
                <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "1rem", fontWeight: 700, marginBottom: 16, color: "var(--neon-cyan)" }}>Configuraciones por Tipo</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={Object.entries(stats.configuracionesPorTipo).map(([k, v]) => ({ name: k, value: v }))}>
                    <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 11 }} />
                    <YAxis tick={{ fill: "#64748b", fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "#0d1117", border: "1px solid rgba(0,212,255,0.2)", borderRadius: 8, color: "#e2e8f0" }} />
                    <Bar dataKey="value" fill="var(--neon-cyan)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            {Object.keys(stats.componentesPorTipo || {}).length > 0 && (
              <div style={{ background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 12, padding: 20 }}>
                <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "1rem", fontWeight: 700, marginBottom: 16, color: "var(--neon-purple)" }}>Componentes por Tipo</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={Object.entries(stats.componentesPorTipo).map(([k, v]) => ({ name: NOMBRE_TIPOS[k as TipoComponente] ?? k, value: v }))} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, value }) => `${value}`}>
                      {Object.keys(stats.componentesPorTipo).map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                    </Pie>
                    <Legend iconSize={10} wrapperStyle={{ fontSize: "0.75rem" }} />
                    <Tooltip contentStyle={{ background: "#0d1117", border: "1px solid rgba(0,212,255,0.2)", borderRadius: 8, color: "#e2e8f0" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* COMPONENTS */}
      {!loading && tab === "components" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
            <span style={{ color: "var(--muted-foreground)", fontSize: "0.9rem" }}>{components.length} componentes en el sistema</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={handleReseed} disabled={reseeding} style={{ background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--muted-foreground)", padding: "8px 14px", borderRadius: 8, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: "0.82rem" }}>
                {reseeding ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <RefreshCw size={14} />} Re-sembrar datos
              </button>
              <button onClick={() => { setEditComp({ ...emptyComp }); setShowCompModal(true); }} style={{ background: "var(--neon-cyan)", color: "#07080f", border: "none", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 6 }}>
                <Plus size={16} /> NUEVO COMPONENTE
              </button>
            </div>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["Nombre", "Tipo", "Marca", "Precio", "Stock", "Propósitos", ""].map((h) => (
                    <th key={h} style={{ textAlign: "left", padding: "10px 12px", fontSize: "0.8rem", color: "var(--muted-foreground)", fontWeight: 600, whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {components.map((comp) => (
                  <tr key={comp.id} style={{ borderBottom: "1px solid rgba(0,212,255,0.06)" }} onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(0,212,255,0.03)")} onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                    <td style={{ padding: "10px 12px", fontSize: "0.85rem", fontWeight: 600, maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{comp.nombre}</td>
                    <td style={{ padding: "10px 12px" }}><span style={{ fontSize: "0.72rem", background: "rgba(0,212,255,0.1)", color: "var(--neon-cyan)", border: "1px solid rgba(0,212,255,0.2)", borderRadius: 6, padding: "2px 8px", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600 }}>{comp.tipo}</span></td>
                    <td style={{ padding: "10px 12px", fontSize: "0.85rem", color: "var(--muted-foreground)" }}>{comp.marca}</td>
                    <td style={{ padding: "10px 12px", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, color: comp.precio === 0 ? "var(--neon-green)" : "var(--neon-cyan)", fontSize: "0.95rem" }}>{comp.precio === 0 ? "Gratis" : `$${comp.precio}`}</td>
                    <td style={{ padding: "10px 12px", fontSize: "0.85rem" }}>{comp.stock}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {(comp.propositos ?? []).slice(0, 3).map((p: string) => (
                          <span key={p} style={{ fontSize: "0.65rem", background: "rgba(168,85,247,0.1)", color: "var(--neon-purple)", border: "1px solid rgba(168,85,247,0.2)", borderRadius: 4, padding: "1px 6px" }}>{p}</span>
                        ))}
                        {(comp.propositos ?? []).length > 3 && <span style={{ fontSize: "0.65rem", color: "var(--muted-foreground)" }}>+{comp.propositos.length - 3}</span>}
                      </div>
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => { setEditComp(comp); setShowCompModal(true); }} style={{ background: "rgba(0,212,255,0.1)", border: "1px solid rgba(0,212,255,0.2)", color: "var(--neon-cyan)", padding: "6px", borderRadius: 6, cursor: "pointer", display: "flex" }}>
                          <Edit3 size={14} />
                        </button>
                        <button onClick={() => handleDeleteComp(comp.id)} style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171", padding: "6px", borderRadius: 6, cursor: "pointer", display: "flex" }}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* USERS */}
      {!loading && tab === "users" && (
        <div>
          <p style={{ color: "var(--muted-foreground)", fontSize: "0.9rem", marginBottom: 16 }}>{users.length} usuario(s) registrado(s)</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {users.map((u) => (
              <div key={u.id} style={{ background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 20px", display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                <div style={{ width: 42, height: 42, borderRadius: "50%", background: u.role === "admin" ? "rgba(0,212,255,0.15)" : "rgba(100,116,139,0.15)", border: `1px solid ${u.role === "admin" ? "rgba(0,212,255,0.3)" : "var(--border)"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {u.role === "admin" ? <Shield size={20} color="var(--neon-cyan)" /> : <User size={20} color="var(--muted-foreground)" />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: "0.95rem" }}>{u.nombre}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--muted-foreground)" }}>{u.email}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", marginTop: 2 }}>Registrado: {new Date(u.fechaRegistro).toLocaleDateString("es-ES")}</div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={() => handleRoleChange(u.id, u.role === "admin" ? "user" : "admin")}
                    style={{ padding: "6px 12px", borderRadius: 8, border: "none", cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, fontSize: "0.8rem", letterSpacing: 0.5,
                      background: u.role === "admin" ? "rgba(239,68,68,0.15)" : "rgba(0,212,255,0.15)",
                      color: u.role === "admin" ? "#f87171" : "var(--neon-cyan)" }}
                  >
                    {u.role === "admin" ? "QUITAR ADMIN" : "HACER ADMIN"}
                  </button>
                  <span style={{ display: "flex", alignItems: "center", padding: "4px 10px", borderRadius: 6, fontSize: "0.75rem", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700,
                    background: u.role === "admin" ? "rgba(0,212,255,0.1)" : "rgba(100,116,139,0.1)",
                    color: u.role === "admin" ? "var(--neon-cyan)" : "var(--muted-foreground)" }}>
                    {u.role === "admin" ? "ADMIN" : "USER"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONFIGURATIONS */}
      {!loading && tab === "configs" && (
        <div>
          <p style={{ color: "var(--muted-foreground)", fontSize: "0.9rem", marginBottom: 16 }}>{configs.length} configuración(es) en el sistema</p>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["Nombre", "Tipo", "Precio Total", "Compatible", "Usuario", "Fecha"].map((h) => (
                    <th key={h} style={{ textAlign: "left", padding: "10px 12px", fontSize: "0.8rem", color: "var(--muted-foreground)", fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {configs.map((cfg) => (
                  <tr key={cfg.id} style={{ borderBottom: "1px solid rgba(0,212,255,0.06)" }} onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(0,212,255,0.03)")} onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                    <td style={{ padding: "10px 12px", fontSize: "0.85rem", fontWeight: 600 }}>{cfg.nombre}</td>
                    <td style={{ padding: "10px 12px" }}><span style={{ fontSize: "0.72rem", background: "rgba(168,85,247,0.1)", color: "var(--neon-purple)", borderRadius: 6, padding: "2px 8px" }}>{cfg.tipo}</span></td>
                    <td style={{ padding: "10px 12px", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, color: "var(--neon-cyan)" }}>${(cfg.precioTotal ?? 0).toLocaleString("en-US")}</td>
                    <td style={{ padding: "10px 12px" }}>
                      {cfg.compatible ? <Check size={16} color="var(--neon-green)" /> : <AlertCircle size={16} color="#f87171" />}
                    </td>
                    <td style={{ padding: "10px 12px", fontSize: "0.8rem", color: "var(--muted-foreground)", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{cfg.userId}</td>
                    <td style={{ padding: "10px 12px", fontSize: "0.8rem", color: "var(--muted-foreground)" }}>{cfg.fechaCreacion ? new Date(cfg.fechaCreacion).toLocaleDateString("es-ES") : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Component Modal */}
      {showCompModal && editComp && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "1rem" }}>
          <div style={{ background: "var(--surface-1)", border: "1px solid rgba(0,212,255,0.3)", borderRadius: 16, padding: "1.5rem", maxWidth: 560, width: "100%", maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "1.3rem", fontWeight: 700, color: "var(--neon-cyan)" }}>{editComp.id ? "Editar Componente" : "Nuevo Componente"}</h3>
              <button onClick={() => { setShowCompModal(false); setEditComp(null); }} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted-foreground)", display: "flex" }}><X size={20} /></button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
              {[["nombre", "Nombre"], ["marca", "Marca"]].map(([field, label]) => (
                <div key={field}>
                  <label style={{ fontSize: "0.8rem", color: "var(--muted-foreground)", display: "block", marginBottom: 4 }}>{label}</label>
                  <input value={editComp[field] ?? ""} onChange={(e) => setEditComp((p: any) => ({ ...p, [field]: e.target.value }))} style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", color: "var(--foreground)", fontSize: "0.9rem", outline: "none", boxSizing: "border-box" }} />
                </div>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
              <div>
                <label style={{ fontSize: "0.8rem", color: "var(--muted-foreground)", display: "block", marginBottom: 4 }}>Tipo</label>
                <select value={editComp.tipo} onChange={(e) => setEditComp((p: any) => ({ ...p, tipo: e.target.value }))} style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", color: "var(--foreground)", fontSize: "0.9rem", outline: "none" }}>
                  {TIPO_COMP_OPCIONES.map((t) => <option key={t} value={t}>{NOMBRE_TIPOS[t]}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "0.8rem", color: "var(--muted-foreground)", display: "block", marginBottom: 4 }}>Precio (USD)</label>
                <input type="number" min="0" value={editComp.precio ?? 0} onChange={(e) => setEditComp((p: any) => ({ ...p, precio: e.target.value }))} style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", color: "var(--foreground)", fontSize: "0.9rem", outline: "none", boxSizing: "border-box" }} />
              </div>
              <div>
                <label style={{ fontSize: "0.8rem", color: "var(--muted-foreground)", display: "block", marginBottom: 4 }}>Stock</label>
                <input type="number" min="0" value={editComp.stock ?? 10} onChange={(e) => setEditComp((p: any) => ({ ...p, stock: e.target.value }))} style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", color: "var(--foreground)", fontSize: "0.9rem", outline: "none", boxSizing: "border-box" }} />
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: "0.8rem", color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Propósitos</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {PROPÓSITO_OPCIONES.map((p) => {
                  const active = (editComp.propositos ?? []).includes(p);
                  return (
                    <button key={p} type="button" onClick={() => setEditComp((prev: any) => ({ ...prev, propositos: active ? prev.propositos.filter((x: string) => x !== p) : [...(prev.propositos ?? []), p] }))}
                      style={{ padding: "4px 10px", borderRadius: 6, fontSize: "0.78rem", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, cursor: "pointer", border: `1px solid ${active ? "var(--neon-cyan)" : "var(--border)"}`, background: active ? "rgba(0,212,255,0.15)" : "var(--surface-2)", color: active ? "var(--neon-cyan)" : "var(--muted-foreground)" }}>
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button onClick={() => { setShowCompModal(false); setEditComp(null); }} style={{ flex: 1, background: "var(--surface-2)", color: "var(--muted-foreground)", border: "1px solid var(--border)", padding: "10px", borderRadius: 10, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600 }}>
                CANCELAR
              </button>
              <button onClick={handleSaveComp} style={{ flex: 1, background: "var(--neon-cyan)", color: "#07080f", border: "none", padding: "10px", borderRadius: 10, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <Check size={16} /> {editComp.id ? "ACTUALIZAR" : "CREAR"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
