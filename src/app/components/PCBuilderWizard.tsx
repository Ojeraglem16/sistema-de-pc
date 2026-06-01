import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Check, AlertTriangle, AlertCircle, Save, Loader2, Info, DollarSign, Cpu, Layers, HardDrive, Zap, Box, Thermometer, MonitorPlay, CircuitBoard, CheckCircle2, Gamepad2, Briefcase, Radio, Palette, Code2, Brain } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "./AuthContext";
import {
  type Componente, type TipoComponente, type TipoPropósito,
  Computadora, crearBuilder, DirectorComputadora,
  TIPOS_PC, NOMBRE_TIPOS, PASOS_WIZARD,
} from "./builder/BuilderPattern";

const TIPO_ICONOS: Record<TipoComponente, React.ElementType> = {
  cpu: Cpu,
  gpu: MonitorPlay,
  ram: Layers,
  motherboard: CircuitBoard,
  almacenamiento: HardDrive,
  fuente: Zap,
  gabinete: Box,
  refrigeracion: Thermometer,
};

const PROPÓSITO_ICON_MAP: Record<string, React.ElementType> = {
  gaming: Gamepad2,
  oficina: Briefcase,
  streaming: Radio,
  diseno: Palette,
  programacion: Code2,
  ia: Brain,
  renderizado: Box,
};

function formatPrecio(p: number) {
  if (p === 0) return "Incluido";
  return `$${p.toLocaleString("en-US")}`;
}

function PriceTag({ precio, size = "md" }: { precio: number; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "0.8rem", md: "1rem", lg: "1.4rem" };
  return (
    <span style={{ color: precio === 0 ? "var(--neon-green)" : "var(--neon-cyan)", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: sizes[size] }}>
      {formatPrecio(precio)}
    </span>
  );
}

interface ComponentCardProps {
  componente: Componente;
  selected: boolean;
  onSelect: () => void;
  compatible?: boolean;
  incompatibleReason?: string;
}

function ComponentCard({ componente, selected, onSelect, compatible = true, incompatibleReason }: ComponentCardProps) {
  const specs = Object.entries(componente.especificaciones).slice(0, 4);
  return (
    <div
      onClick={!incompatibleReason ? onSelect : undefined}
      style={{
        background: selected ? "rgba(0,212,255,0.08)" : "var(--surface-1)",
        border: `1px solid ${selected ? "var(--neon-cyan)" : incompatibleReason ? "rgba(239,68,68,0.4)" : "var(--border)"}`,
        borderRadius: 12, padding: 16, cursor: incompatibleReason ? "not-allowed" : "pointer",
        opacity: incompatibleReason ? 0.5 : 1,
        transition: "all 0.15s", position: "relative",
        boxShadow: selected ? "0 0 20px rgba(0,212,255,0.15)" : "none",
      }}
      onMouseEnter={(e) => { if (!incompatibleReason && !selected) (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(0,212,255,0.4)"; }}
      onMouseLeave={(e) => { if (!selected) (e.currentTarget as HTMLDivElement).style.borderColor = incompatibleReason ? "rgba(239,68,68,0.4)" : "var(--border)"; }}
    >
      {selected && (
        <div style={{ position: "absolute", top: 10, right: 10, width: 22, height: 22, borderRadius: "50%", background: "var(--neon-cyan)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Check size={14} color="#07080f" strokeWidth={3} />
        </div>
      )}
      {incompatibleReason && (
        <div style={{ position: "absolute", top: 10, right: 10 }}>
          <AlertCircle size={18} color="#f87171" />
        </div>
      )}
      <div style={{ fontWeight: 600, fontSize: "0.85rem", marginBottom: 2, color: selected ? "var(--neon-cyan)" : "var(--foreground)", paddingRight: 30, lineHeight: 1.3 }}>
        {componente.nombre}
      </div>
      <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", marginBottom: 10 }}>{componente.marca}</div>
      <div style={{ marginBottom: 10 }}>
        {specs.map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", marginBottom: 2 }}>
            <span style={{ color: "var(--muted-foreground)", textTransform: "capitalize" }}>{k}</span>
            <span style={{ color: "var(--foreground)", fontWeight: 500, textAlign: "right", maxWidth: "55%" }}>{String(v)}</span>
          </div>
        ))}
      </div>
      {incompatibleReason && (
        <div style={{ fontSize: "0.7rem", color: "#f87171", background: "rgba(239,68,68,0.1)", borderRadius: 6, padding: "4px 8px", marginBottom: 8 }}>
          {incompatibleReason}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <PriceTag precio={componente.precio} size="md" />
        <div style={{ fontSize: "0.7rem", color: "var(--muted-foreground)" }}>Stock: {componente.stock}</div>
      </div>
    </div>
  );
}

export default function PCBuilderWizard({ onViewConfigs }: { onViewConfigs: () => void }) {
  const { apiRequest, user } = useAuth();
  const [step, setStep] = useState<"tipo" | number>("tipo");
  const [tipoPropósito, setTipoPropósito] = useState<TipoPropósito | null>(null);
  const [allComponents, setAllComponents] = useState<Componente[]>([]);
  const [computadora, setComputadora] = useState<Computadora | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [configNombre, setConfigNombre] = useState("");
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [compatStatus, setCompatStatus] = useState<ReturnType<Computadora["validarCompatibilidad"]> | null>(null);

  const loadComponents = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/components");
      if (res.ok) {
        const data = await res.json();
        setAllComponents(data);
      }
    } catch (err) {
      toast.error("Error al cargar componentes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadComponents(); }, []);

  const initBuilder = useCallback((tipo: TipoPropósito) => {
    if (allComponents.length === 0) return;
    const builder = crearBuilder(tipo);
    const director = new DirectorComputadora(builder);
    const pc = director.construirPCCompleta(allComponents);
    setComputadora(pc);
    setCompatStatus(pc.validarCompatibilidad());
    setStep(0);
  }, [allComponents]);

  const handleTipoSelect = (tipo: TipoPropósito) => {
    setTipoPropósito(tipo);
    initBuilder(tipo);
  };

  const currentStepType: TipoComponente | null = typeof step === "number" ? PASOS_WIZARD[step] : null;

  const getCompatibilityFilter = (candidato: Componente): string | undefined => {
    if (!computadora || !currentStepType) return undefined;
    const cpu = computadora.getParte("cpu");
    const mobo = computadora.getParte("motherboard");
    const gpu = computadora.getParte("gpu");
    const fuente = computadora.getParte("fuente");

    if (currentStepType === "motherboard" && cpu) {
      const cpuSocket = cpu.compatibilidad.socket;
      const moboSocket = candidato.compatibilidad.socket;
      if (cpuSocket && moboSocket && cpuSocket !== moboSocket) {
        return `Socket ${moboSocket} ≠ CPU ${cpuSocket}`;
      }
    }
    if (currentStepType === "ram" && mobo) {
      const tiposRAM = mobo.compatibilidad.tiposRAM ?? [];
      const ramTipo = candidato.especificaciones.tipo as string;
      if (tiposRAM.length > 0 && ramTipo && !tiposRAM.includes(ramTipo)) {
        return `${ramTipo} no soportado (requiere ${tiposRAM.join("/")})`;
      }
    }
    if (currentStepType === "gabinete" && mobo) {
      const moboForm = mobo.especificaciones.formFactor as string;
      const caseForms = candidato.compatibilidad.formFactors ?? ["ATX"];
      if (moboForm && !caseForms.includes(moboForm)) {
        return `No soporta ${moboForm}`;
      }
    }
    if (currentStepType === "fuente" && cpu) {
      const cpuTDP = cpu?.compatibilidad.potenciaRequerida ?? 0;
      const gpuTDP = gpu?.compatibilidad.potenciaRequerida ?? 0;
      const requerida = cpuTDP + gpuTDP + 100;
      const provee = candidato.compatibilidad.potenciaMaxima ?? 0;
      if (provee > 0 && provee < requerida) {
        return `${provee}W insuficiente (se necesitan ${requerida}W)`;
      }
    }
    return undefined;
  };

  const handleComponentSelect = (tipo: TipoComponente, componente: Componente) => {
    if (!computadora) return;
    const newPC = new Computadora();
    newPC.nombre = computadora.nombre;
    newPC.tipo = computadora.tipo;
    newPC.componentes = { ...computadora.componentes, [tipo]: componente };
    const clearDependentParts = (pc: Computadora, selectedTipo: TipoComponente) => {
      const cpu = pc.getParte("cpu");
      const motherboard = pc.getParte("motherboard");
      const gpu = pc.getParte("gpu");
      const ram = pc.getParte("ram");
      const fuente = pc.getParte("fuente");
      const gabinete = pc.getParte("gabinete");

      if (selectedTipo === "cpu") {
        if (cpu && motherboard && cpu.compatibilidad.socket && motherboard.compatibilidad.socket && cpu.compatibilidad.socket !== motherboard.compatibilidad.socket) {
          delete pc.componentes.motherboard;
          delete pc.componentes.ram;
          delete pc.componentes.fuente;
          delete pc.componentes.gabinete;
        }
      }

      if (selectedTipo === "motherboard") {
        if (motherboard) {
          const tiposRAM = motherboard.compatibilidad.tiposRAM ?? [];
          if (ram && tiposRAM.length > 0 && !tiposRAM.includes(ram.especificaciones.tipo as string)) {
            delete pc.componentes.ram;
          }
          const moboForm = motherboard.especificaciones.formFactor as string;
          if (gabinete && moboForm && !(gabinete.compatibilidad.formFactors ?? ["ATX"]).includes(moboForm)) {
            delete pc.componentes.gabinete;
          }
        }
      }

      if (selectedTipo === "gpu") {
        if (gpu && cpu && fuente) {
          const requerida = (cpu.compatibilidad.potenciaRequerida ?? 0) + (gpu.compatibilidad.potenciaRequerida ?? 0) + 100;
          if ((fuente.compatibilidad.potenciaMaxima ?? 0) < requerida) {
            delete pc.componentes.fuente;
          }
        }
      }
    };
    clearDependentParts(newPC, tipo);
    setComputadora(newPC);
    setCompatStatus(newPC.validarCompatibilidad());
  };

  const getComponentsByStep = (tipo: TipoComponente): Componente[] => {
    return allComponents.filter((c) => c.tipo === tipo && c.stock > 0);
  };

  const handleSave = async () => {
    if (!computadora || !configNombre.trim()) { toast.error("Ingresa un nombre para la configuración"); return; }
    setSaving(true);
    try {
      const resumen = computadora.getResumen();
      const componentIds: Record<string, string> = {};
      (Object.entries(computadora.componentes) as [TipoComponente, Componente][]).forEach(([tipo, comp]) => {
        if (comp) componentIds[tipo] = comp.id;
      });

      const res = await apiRequest("/configurations", {
        method: "POST",
        body: JSON.stringify({
          nombre: configNombre,
          tipo: tipoPropósito,
          componentIds,
          componentesDetalle: computadora.componentes,
          precioTotal: resumen.precioTotal,
          compatible: resumen.compatibilidad.compatible,
          notas: "",
        }),
      });
      if (res.ok) {
        toast.success("¡Configuración guardada exitosamente!");
        setShowSaveModal(false);
        setConfigNombre("");
      } else {
        const err = await res.json();
        toast.error(err.error || "Error al guardar");
      }
    } finally {
      setSaving(false);
    }
  };

  const tipoPCInfo = TIPOS_PC.find((t) => t.tipo === tipoPropósito);
  const precioTotal = computadora?.getPrecioTotal() ?? 0;

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "60vh", gap: 16 }}>
        <Loader2 size={40} color="var(--neon-cyan)" style={{ animation: "spin 1s linear infinite" }} />
        <p style={{ color: "var(--muted-foreground)" }}>Cargando componentes...</p>
      </div>
    );
  }

  // Step: Select PC Type
  if (step === "tipo") {
    return (
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem 1rem" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <h1 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "2rem", fontWeight: 700, marginBottom: 8 }}>
            Selecciona el Tipo de PC
          </h1>
          <p style={{ color: "var(--muted-foreground)" }}>El Director seleccionará el Builder concreto adecuado y sugerirá componentes compatibles</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
          {TIPOS_PC.map((t) => {
            const Icon = PROPÓSITO_ICON_MAP[t.tipo] ?? Cpu;
            return (
              <button
                key={t.tipo}
                onClick={() => handleTipoSelect(t.tipo)}
                style={{ background: "var(--surface-1)", border: `2px solid var(--border)`, borderRadius: 14, padding: "1.5rem 1rem", cursor: "pointer", textAlign: "center", transition: "all 0.2s", color: "var(--foreground)" }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = t.color;
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = `0 0 24px ${t.color}25`;
                  (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-2px)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border)";
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = "none";
                  (e.currentTarget as HTMLButtonElement).style.transform = "none";
                }}
              >
                <div style={{ width: 56, height: 56, borderRadius: 14, background: `${t.color}18`, border: `1px solid ${t.color}40`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                  {Icon && <Icon size={28} color={t.color} />}
                </div>
                <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "1.05rem", marginBottom: 6, color: t.color }}>{t.nombre}</div>
                <div style={{ fontSize: "0.8rem", color: "var(--muted-foreground)", lineHeight: 1.4 }}>{t.descripcion}</div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Wizard Steps (component selection)
  const stepIndex = step as number;
  const isLastStep = stepIndex === PASOS_WIZARD.length - 1;
  const isResumenStep = stepIndex === PASOS_WIZARD.length;
  const StepIcon = currentStepType ? TIPO_ICONOS[currentStepType] : Check;
  const componentsForStep = currentStepType ? getComponentsByStep(currentStepType) : [];
  const selectedForStep = currentStepType ? computadora?.getParte(currentStepType) : undefined;

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "1.5rem 1rem", fontFamily: "'Exo 2', 'Inter', sans-serif" }}>
      {/* Header con precio */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            onClick={() => { setStep("tipo"); setComputadora(null); }}
            style={{ background: "none", border: "1px solid var(--border)", borderRadius: 8, padding: "6px 12px", cursor: "pointer", color: "var(--muted-foreground)", display: "flex", alignItems: "center", gap: 6, fontSize: "0.85rem" }}
          >
            <ChevronLeft size={16} /> Cambiar tipo
          </button>
          {tipoPCInfo && (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: tipoPCInfo.color }} />
              <span style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 600, color: tipoPCInfo.color }}>{tipoPCInfo.nombre}</span>
            </div>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {compatStatus && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.8rem", color: compatStatus.compatible ? "var(--neon-green)" : "#f87171" }}>
              {compatStatus.compatible ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
              {compatStatus.compatible ? "Compatible" : `${compatStatus.errores.length} error(es)`}
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--surface-2)", border: "1px solid rgba(0,212,255,0.2)", borderRadius: 10, padding: "8px 16px" }}>
            <DollarSign size={16} color="var(--neon-cyan)" />
            <span style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "1.3rem", color: "var(--neon-cyan)" }}>
              ${precioTotal.toLocaleString("en-US")}
            </span>
          </div>
          <button
            onClick={() => setShowSaveModal(true)}
            style={{ background: "var(--neon-cyan)", color: "#07080f", border: "none", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 6 }}
          >
            <Save size={14} /> GUARDAR
          </button>
        </div>
      </div>

      {/* Step progress bar */}
      <div style={{ display: "flex", gap: 4, marginBottom: 24, flexWrap: "wrap" }}>
        {PASOS_WIZARD.map((tipo, i) => {
          const Icon = TIPO_ICONOS[tipo];
          const isActive = i === stepIndex;
          const isDone = i < stepIndex;
          const hasComp = computadora?.getParte(tipo);
          return (
            <button
              key={tipo}
              onClick={() => setStep(i)}
              title={NOMBRE_TIPOS[tipo]}
              style={{ flex: 1, minWidth: 44, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: "8px 4px", borderRadius: 8, border: `1px solid ${isActive ? "var(--neon-cyan)" : isDone || hasComp ? "rgba(0,212,255,0.3)" : "var(--border)"}`, background: isActive ? "rgba(0,212,255,0.1)" : "var(--surface-1)", cursor: "pointer", transition: "all 0.15s" }}
            >
              <Icon size={16} color={isActive ? "var(--neon-cyan)" : isDone || hasComp ? "rgba(0,212,255,0.6)" : "var(--muted-foreground)"} />
              <span style={{ fontSize: "0.6rem", color: isActive ? "var(--neon-cyan)" : "var(--muted-foreground)", textAlign: "center", lineHeight: 1.2 }}>
                {NOMBRE_TIPOS[tipo].split(" ")[0]}
              </span>
            </button>
          );
        })}
        <button
          onClick={() => setStep(PASOS_WIZARD.length)}
          style={{ flex: 1, minWidth: 44, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: "8px 4px", borderRadius: 8, border: `1px solid ${isResumenStep ? "var(--neon-green)" : "var(--border)"}`, background: isResumenStep ? "rgba(34,197,94,0.1)" : "var(--surface-1)", cursor: "pointer" }}
          title="Resumen"
        >
          <Check size={16} color={isResumenStep ? "var(--neon-green)" : "var(--muted-foreground)"} />
          <span style={{ fontSize: "0.6rem", color: isResumenStep ? "var(--neon-green)" : "var(--muted-foreground)" }}>Resumen</span>
        </button>
      </div>

      {/* Compatibility warnings */}
      {compatStatus && (compatStatus.errores.length > 0 || compatStatus.advertencias.length > 0) && (
        <div style={{ marginBottom: 16, display: "flex", flexDirection: "column", gap: 8 }}>
          {compatStatus.errores.map((err, i) => (
            <div key={i} style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, padding: "10px 14px", display: "flex", alignItems: "flex-start", gap: 8, color: "#f87171", fontSize: "0.82rem" }}>
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} /> {err}
            </div>
          ))}
          {compatStatus.advertencias.map((warn, i) => (
            <div key={i} style={{ background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.3)", borderRadius: 8, padding: "10px 14px", display: "flex", alignItems: "flex-start", gap: 8, color: "#fbbf24", fontSize: "0.82rem" }}>
              <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} /> {warn}
            </div>
          ))}
        </div>
      )}

      {/* Component selection */}
      {!isResumenStep && currentStepType && (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <StepIcon size={20} color="var(--neon-cyan)" />
            <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "1.3rem", fontWeight: 700, color: "var(--neon-cyan)" }}>
              {NOMBRE_TIPOS[currentStepType]}
            </h2>
            <span style={{ fontSize: "0.8rem", color: "var(--muted-foreground)", marginLeft: "auto" }}>
              {componentsForStep.length} opciones disponibles
            </span>
          </div>

          {selectedForStep && (
            <div style={{ background: "rgba(0,212,255,0.05)", border: "1px solid rgba(0,212,255,0.2)", borderRadius: 10, padding: "10px 14px", marginBottom: 16, display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem" }}>
              <Info size={15} color="var(--neon-cyan)" />
              <span style={{ color: "var(--muted-foreground)" }}>Seleccionado: </span>
              <span style={{ color: "var(--neon-cyan)", fontWeight: 600 }}>{selectedForStep.nombre}</span>
              <span style={{ marginLeft: "auto" }}><PriceTag precio={selectedForStep.precio} size="sm" /></span>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14, marginBottom: 24 }}>
            {componentsForStep.map((comp) => {
              const incompatible = getCompatibilityFilter(comp);
              return (
                <ComponentCard
                  key={comp.id}
                  componente={comp}
                  selected={selectedForStep?.id === comp.id}
                  onSelect={() => handleComponentSelect(currentStepType, comp)}
                  compatible={!incompatible}
                  incompatibleReason={incompatible}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Resumen final */}
      {isResumenStep && computadora && (
        <div>
          <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "1.5rem", fontWeight: 700, marginBottom: 20, color: "var(--neon-green)" }}>
            Resumen de Configuración
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 14, marginBottom: 24 }}>
            {(Object.entries(computadora.componentes) as [TipoComponente, Componente][]).map(([tipo, comp]) => {
              if (!comp) return null;
              const Icon = TIPO_ICONOS[tipo];
              return (
                <div key={tipo} style={{ background: "var(--surface-1)", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "rgba(0,212,255,0.1)", border: "1px solid rgba(0,212,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={18} color="var(--neon-cyan)" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "0.72rem", color: "var(--muted-foreground)", marginBottom: 2 }}>{NOMBRE_TIPOS[tipo]}</div>
                    <div style={{ fontSize: "0.88rem", fontWeight: 600, color: "var(--foreground)", marginBottom: 4, lineHeight: 1.3 }}>{comp.nombre}</div>
                    <PriceTag precio={comp.precio} size="sm" />
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ background: "var(--surface-2)", border: "1px solid rgba(0,212,255,0.2)", borderRadius: 12, padding: "20px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
            <div>
              <div style={{ fontSize: "0.85rem", color: "var(--muted-foreground)", marginBottom: 4 }}>Precio Total Configuración</div>
              <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "2.2rem", fontWeight: 700, color: "var(--neon-cyan)" }}>
                ${precioTotal.toLocaleString("en-US")} USD
              </div>
            </div>
            <button
              onClick={() => setShowSaveModal(true)}
              style={{ background: "linear-gradient(135deg, var(--neon-cyan), var(--neon-purple))", color: "#fff", border: "none", padding: "12px 28px", borderRadius: 10, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: "1rem", letterSpacing: 1, display: "flex", alignItems: "center", gap: 8 }}
            >
              <Save size={18} /> GUARDAR CONFIGURACIÓN
            </button>
          </div>
        </div>
      )}

      {/* Navigation */}
      {!isResumenStep && (
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
          <button
            onClick={() => setStep((s) => typeof s === "number" && s > 0 ? s - 1 : "tipo")}
            style={{ background: "var(--surface-2)", color: "var(--foreground)", border: "1px solid var(--border)", padding: "10px 20px", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontFamily: "'Rajdhani', sans-serif", fontWeight: 600 }}
          >
            <ChevronLeft size={18} /> ANTERIOR
          </button>
          <button
            onClick={() => setStep((s) => typeof s === "number" ? s + 1 : 0)}
            style={{ background: isLastStep ? "linear-gradient(135deg, var(--neon-green), #16a34a)" : "linear-gradient(135deg, var(--neon-cyan), #0099cc)", color: isLastStep ? "#fff" : "#07080f", border: "none", padding: "10px 24px", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: 1 }}
          >
            {isLastStep ? "VER RESUMEN" : "SIGUIENTE"} <ChevronRight size={18} />
          </button>
        </div>
      )}

      {/* Save Modal */}
      {showSaveModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "1rem" }}>
          <div style={{ background: "var(--surface-1)", border: "1px solid rgba(0,212,255,0.3)", borderRadius: 16, padding: "2rem", maxWidth: 440, width: "100%", boxShadow: "0 0 60px rgba(0,212,255,0.1)" }}>
            <h3 style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: "1.4rem", fontWeight: 700, marginBottom: 8, color: "var(--neon-cyan)" }}>Guardar Configuración</h3>
            <p style={{ color: "var(--muted-foreground)", fontSize: "0.85rem", marginBottom: 20 }}>
              Precio total: <strong style={{ color: "var(--neon-cyan)" }}>${precioTotal.toLocaleString("en-US")}</strong>
            </p>
            <input
              type="text"
              placeholder="Nombre de tu configuración..."
              value={configNombre}
              onChange={(e) => setConfigNombre(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
              style={{ width: "100%", background: "var(--surface-2)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 16px", color: "var(--foreground)", fontSize: "0.95rem", outline: "none", boxSizing: "border-box", marginBottom: 16 }}
            />
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setShowSaveModal(false)} style={{ flex: 1, background: "var(--surface-2)", color: "var(--muted-foreground)", border: "1px solid var(--border)", padding: "10px", borderRadius: 10, cursor: "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 600 }}>
                CANCELAR
              </button>
              <button onClick={handleSave} disabled={saving} style={{ flex: 1, background: saving ? "var(--surface-3)" : "var(--neon-cyan)", color: saving ? "var(--muted-foreground)" : "#07080f", border: "none", padding: "10px", borderRadius: 10, cursor: saving ? "not-allowed" : "pointer", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                {saving ? <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} /> : <Save size={16} />}
                {saving ? "GUARDANDO..." : "GUARDAR"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
