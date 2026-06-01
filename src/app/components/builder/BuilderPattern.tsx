// =====================================================================
// PATRÓN DE DISEÑO CREACIONAL: BUILDER
// SICOP-GAMER - Sistema Inteligente de Configuración de PCs Gamer
// ISO/IEC 25000 - Calidad de Software
// =====================================================================

// =====================================================================
// TIPOS E INTERFACES
// =====================================================================

export type TipoComponente =
  | "cpu"
  | "gpu"
  | "ram"
  | "motherboard"
  | "almacenamiento"
  | "fuente"
  | "gabinete"
  | "refrigeracion";

export type TipoPropósito =
  | "gaming"
  | "oficina"
  | "streaming"
  | "diseno"
  | "programacion"
  | "ia"
  | "renderizado";

export interface Componente {
  id: string;
  tipo: TipoComponente;
  nombre: string;
  marca: string;
  precio: number;
  stock: number;
  especificaciones: Record<string, string | number>;
  compatibilidad: {
    socket?: string;          // LGA1700, AM5, AM4 (CPU y Motherboard)
    tiposRAM?: string[];      // ["DDR5", "DDR4"] (Motherboard)
    formFactors?: string[];   // ["ATX", "mATX"] (Gabinete: cuáles soporta)
    potenciaMaxima?: number;  // Watts que provee (PSU)
    potenciaRequerida?: number; // Watts que consume (CPU, GPU)
  };
  propositos: TipoPropósito[];
}

export interface ResultadoCompatibilidad {
  compatible: boolean;
  errores: string[];
  advertencias: string[];
  potenciaTotal?: number;
  potenciaDisponible?: number;
}

// =====================================================================
// PRODUCTO: Computadora
// Clase que representa el objeto final construido
// =====================================================================

export class Computadora {
  nombre: string = "";
  tipo: TipoPropósito | "" = "";
  componentes: Partial<Record<TipoComponente, Componente>> = {};

  setParte(tipo: TipoComponente, componente: Componente): void {
    this.componentes[tipo] = componente;
  }

  getParte(tipo: TipoComponente): Componente | undefined {
    return this.componentes[tipo];
  }

  getPrecioTotal(): number {
    return Object.values(this.componentes).reduce(
      (sum, c) => sum + (c?.precio ?? 0),
      0
    );
  }

  getComponentesCompletos(): boolean {
    const requeridos: TipoComponente[] = ["cpu", "motherboard", "ram", "almacenamiento", "fuente", "gabinete", "refrigeracion"];
    return requeridos.every((t) => this.componentes[t] !== undefined);
  }

  validarCompatibilidad(): ResultadoCompatibilidad {
    const errores: string[] = [];
    const advertencias: string[] = [];

    const cpu = this.componentes.cpu;
    const motherboard = this.componentes.motherboard;
    const ram = this.componentes.ram;
    const gabinete = this.componentes.gabinete;
    const fuente = this.componentes.fuente;
    const gpu = this.componentes.gpu;

    // 1. Compatibilidad CPU-Motherboard (socket)
    if (cpu && motherboard) {
      const cpuSocket = cpu.compatibilidad.socket;
      const moboSocket = motherboard.compatibilidad.socket;
      if (cpuSocket && moboSocket && cpuSocket !== moboSocket) {
        errores.push(
          `Socket incompatible: CPU ${cpu.nombre} usa ${cpuSocket}, pero la tarjeta madre ${motherboard.nombre} requiere ${moboSocket}`
        );
      }
    }

    // 2. Compatibilidad RAM-Motherboard (tipo DDR4/DDR5)
    if (ram && motherboard) {
      const ramTipo = ram.especificaciones.tipo as string;
      const moboRAMTypes = motherboard.compatibilidad.tiposRAM ?? [];
      if (ramTipo && moboRAMTypes.length > 0 && !moboRAMTypes.includes(ramTipo)) {
        errores.push(
          `RAM incompatible: La memoria ${ram.nombre} es ${ramTipo}, pero la tarjeta madre ${motherboard.nombre} solo soporta ${moboRAMTypes.join(", ")}`
        );
      }
    }

    // 3. Compatibilidad Gabinete-Motherboard (factor de forma)
    if (gabinete && motherboard) {
      const moboForm = motherboard.especificaciones.formFactor as string;
      const caseSoporta = gabinete.compatibilidad.formFactors ?? ["ATX"];
      if (moboForm && !caseSoporta.includes(moboForm)) {
        errores.push(
          `Gabinete incompatible: El gabinete ${gabinete.nombre} no soporta el formato ${moboForm} de la tarjeta madre ${motherboard.nombre}. Formatos soportados: ${caseSoporta.join(", ")}`
        );
      }
    }

    // 4. Verificación de potencia (PSU suficiente)
    const cpuTDP = cpu?.compatibilidad.potenciaRequerida ?? 0;
    const gpuTDP = gpu?.compatibilidad.potenciaRequerida ?? 0;
    const potenciaTotal = cpuTDP + gpuTDP + 100; // +100W de overhead del sistema
    const potenciaDisponible = fuente?.compatibilidad.potenciaMaxima ?? 0;

    if (fuente && (cpu || gpu)) {
      if (potenciaDisponible < potenciaTotal) {
        errores.push(
          `Fuente de poder insuficiente: Se necesitan ${potenciaTotal}W (CPU: ${cpuTDP}W + GPU: ${gpuTDP}W + overhead: 100W) pero la fuente ${fuente.nombre} provee solo ${potenciaDisponible}W`
        );
      } else if (potenciaDisponible < potenciaTotal * 1.2) {
        advertencias.push(
          `Poca reserva de potencia: Se recomienda al menos ${Math.ceil(potenciaTotal * 1.2)}W para mayor estabilidad y vida útil de los componentes`
        );
      }
    }

    // 5. Advertencias de propósito
    if (this.tipo === "ia" && gpu) {
      const esNvidia = gpu.marca === "NVIDIA";
      if (!esNvidia) {
        advertencias.push(
          `Para IA/Machine Learning se recomienda GPU NVIDIA por compatibilidad con CUDA y frameworks como PyTorch/TensorFlow`
        );
      }
    }

    return {
      compatible: errores.length === 0,
      errores,
      advertencias,
      potenciaTotal,
      potenciaDisponible,
    };
  }

  getResumen() {
    return {
      nombre: this.nombre,
      tipo: this.tipo,
      componentes: this.componentes,
      precioTotal: this.getPrecioTotal(),
      compatibilidad: this.validarCompatibilidad(),
      completa: this.getComponentesCompletos(),
    };
  }
}

// =====================================================================
// BUILDER ABSTRACTO: ComputadoraBuilder
// Define la interfaz para construir partes del objeto Computadora
// =====================================================================

export abstract class ComputadoraBuilder {
  protected computadora: Computadora;

  constructor() {
    this.computadora = new Computadora();
    this.inicializar();
  }

  protected inicializar(): void {
    // Subclases pueden sobreescribir para configurar nombre/tipo
  }

  reset(): void {
    this.computadora = new Computadora();
    this.inicializar();
  }

  abstract getTipo(): string;
  abstract getProposito(): TipoPropósito;
  abstract getDescripcion(): string;
  abstract getIcono(): string;
  abstract getColor(): string;

  // Métodos abstractos para cada parte
  abstract seleccionarCPU(disponibles: Componente[]): this;
  abstract seleccionarMotherboard(disponibles: Componente[]): this;
  abstract seleccionarRAM(disponibles: Componente[]): this;
  abstract seleccionarGPU(disponibles: Componente[]): this;
  abstract seleccionarAlmacenamiento(disponibles: Componente[]): this;
  abstract seleccionarFuente(disponibles: Componente[]): this;
  abstract seleccionarGabinete(disponibles: Componente[]): this;
  abstract seleccionarRefrigeracion(disponibles: Componente[]): this;

  // Setters manuales para el wizard (el usuario elige)
  setCPU(c: Componente): this { this.computadora.setParte("cpu", c); return this; }
  setGPU(c: Componente): this { this.computadora.setParte("gpu", c); return this; }
  setRAM(c: Componente): this { this.computadora.setParte("ram", c); return this; }
  setMotherboard(c: Componente): this { this.computadora.setParte("motherboard", c); return this; }
  setAlmacenamiento(c: Componente): this { this.computadora.setParte("almacenamiento", c); return this; }
  setFuente(c: Componente): this { this.computadora.setParte("fuente", c); return this; }
  setGabinete(c: Componente): this { this.computadora.setParte("gabinete", c); return this; }
  setRefrigeracion(c: Componente): this { this.computadora.setParte("refrigeracion", c); return this; }

  getResult(): Computadora {
    const result = this.computadora;
    this.reset();
    return result;
  }

  // Métodos de ayuda para selección
  protected filtrarPorTipo(disponibles: Componente[], tipo: TipoComponente): Componente[] {
    return disponibles.filter((c) => c.tipo === tipo && c.stock > 0);
  }

  protected filtrarPorProposito(disponibles: Componente[], tipo: TipoComponente): Componente[] {
    const proposito = this.getProposito();
    return disponibles.filter(
      (c) => c.tipo === tipo && c.stock > 0 && c.propositos.includes(proposito)
    );
  }

  protected ordenarPorPrecioDesc(lista: Componente[]): Componente[] {
    return [...lista].sort((a, b) => b.precio - a.precio);
  }

  protected ordenarPorPrecioAsc(lista: Componente[]): Componente[] {
    return [...lista].sort((a, b) => a.precio - b.precio);
  }

  protected seleccionarMejor(disponibles: Componente[], tipo: TipoComponente): Componente | undefined {
    return this.ordenarPorPrecioDesc(this.filtrarPorProposito(disponibles, tipo))[0];
  }

  protected seleccionarEconomico(disponibles: Componente[], tipo: TipoComponente): Componente | undefined {
    return this.ordenarPorPrecioAsc(this.filtrarPorProposito(disponibles, tipo))[0];
  }

  // Selección de motherboard compatible con el CPU ya elegido
  protected seleccionarMotherboardCompatible(disponibles: Componente[]): Componente | undefined {
    const cpu = this.computadora.getParte("cpu");
    const socket = cpu?.compatibilidad.socket;
    const proposito = this.getProposito();

    const opciones = disponibles.filter(
      (c) =>
        c.tipo === "motherboard" &&
        c.stock > 0 &&
        c.propositos.includes(proposito) &&
        (!socket || c.compatibilidad.socket === socket)
    );
    return this.ordenarPorPrecioDesc(opciones)[0];
  }

  // Selección de RAM compatible con la motherboard ya elegida
  protected seleccionarRAMCompatible(disponibles: Componente[]): Componente | undefined {
    const mobo = this.computadora.getParte("motherboard");
    const tiposRAM = mobo?.compatibilidad.tiposRAM ?? ["DDR5", "DDR4"];
    const proposito = this.getProposito();

    const opciones = disponibles.filter(
      (c) =>
        c.tipo === "ram" &&
        c.stock > 0 &&
        c.propositos.includes(proposito) &&
        tiposRAM.includes(c.especificaciones.tipo as string)
    );
    return this.ordenarPorPrecioDesc(opciones)[0];
  }

  // Selección de fuente suficiente para CPU+GPU
  protected seleccionarFuenteAdecuada(disponibles: Componente[]): Componente | undefined {
    const cpu = this.computadora.getParte("cpu");
    const gpu = this.computadora.getParte("gpu");
    const cpuTDP = cpu?.compatibilidad.potenciaRequerida ?? 0;
    const gpuTDP = gpu?.compatibilidad.potenciaRequerida ?? 0;
    const requerida = cpuTDP + gpuTDP + 150;
    const proposito = this.getProposito();

    const opciones = disponibles.filter(
      (c) =>
        c.tipo === "fuente" &&
        c.stock > 0 &&
        c.propositos.includes(proposito) &&
        (c.compatibilidad.potenciaMaxima ?? 0) >= requerida
    );
    return this.ordenarPorPrecioAsc(opciones)[0];
  }

  // Selección de gabinete compatible con la motherboard
  protected seleccionarGabineteCompatible(disponibles: Componente[]): Componente | undefined {
    const mobo = this.computadora.getParte("motherboard");
    const moboForm = mobo?.especificaciones.formFactor as string | undefined;
    const proposito = this.getProposito();

    const opciones = disponibles.filter(
      (c) =>
        c.tipo === "gabinete" &&
        c.stock > 0 &&
        c.propositos.includes(proposito) &&
        (!moboForm || (c.compatibilidad.formFactors ?? ["ATX"]).includes(moboForm))
    );
    return this.ordenarPorPrecioDesc(opciones)[0];
  }
}

// =====================================================================
// BUILDER CONCRETO 1: PCGamerBuilder
// =====================================================================

export class PCGamerBuilder extends ComputadoraBuilder {
  protected inicializar(): void {
    this.computadora.nombre = "PC Gamer";
    this.computadora.tipo = "gaming";
  }

  getTipo() { return "PC Gamer"; }
  getProposito(): TipoPropósito { return "gaming"; }
  getDescripcion() { return "Rendimiento máximo en juegos AAA con alta tasa de fotogramas"; }
  getIcono() { return "Gamepad2"; }
  getColor() { return "#00f5ff"; }

  seleccionarCPU(disponibles: Componente[]): this {
    // Gaming: Mejor CPU disponible con preferencia por Intel (mejor IPC single-core)
    const opciones = this.filtrarPorProposito(disponibles, "cpu");
    const intelFirst = [...opciones].sort((a, b) => {
      const aScore = (a.marca === "Intel" ? 100 : 0) + a.precio;
      const bScore = (b.marca === "Intel" ? 100 : 0) + b.precio;
      return bScore - aScore;
    });
    if (intelFirst[0]) this.setCPU(intelFirst[0]);
    return this;
  }

  seleccionarMotherboard(disponibles: Componente[]): this {
    const mobo = this.seleccionarMotherboardCompatible(disponibles);
    if (mobo) this.setMotherboard(mobo);
    return this;
  }

  seleccionarRAM(disponibles: Componente[]): this {
    const mobo = this.computadora.getParte("motherboard");
    const tiposRAM = mobo?.compatibilidad.tiposRAM ?? ["DDR5"];
    // Gaming: 32GB DDR5 preferido
    const opciones = this.filtrarPorTipo(disponibles, "ram")
      .filter((r) => tiposRAM.includes(r.especificaciones.tipo as string) && r.propositos.includes("gaming"));
    const ddr5_32 = opciones.find(
      (r) => r.especificaciones.tipo === "DDR5" && parseInt(r.especificaciones.capacidad as string) >= 32
    );
    const mejor = ddr5_32 ?? this.ordenarPorPrecioDesc(opciones)[0];
    if (mejor) this.setRAM(mejor);
    return this;
  }

  seleccionarGPU(disponibles: Componente[]): this {
    // Gaming: mejor GPU posible
    const mejor = this.seleccionarMejor(disponibles, "gpu");
    if (mejor) this.setGPU(mejor);
    return this;
  }

  seleccionarAlmacenamiento(disponibles: Componente[]): this {
    // Gaming: NVMe PCIe 4.0 rápido
    const opciones = this.filtrarPorProposito(disponibles, "almacenamiento");
    const nvme = opciones.filter((s) => (s.especificaciones.tipo as string)?.includes("NVMe PCIe 4"));
    const mejor = this.ordenarPorPrecioDesc(nvme)[0] ?? this.seleccionarMejor(disponibles, "almacenamiento");
    if (mejor) this.setAlmacenamiento(mejor);
    return this;
  }

  seleccionarFuente(disponibles: Componente[]): this {
    const fuente = this.seleccionarFuenteAdecuada(disponibles);
    if (fuente) this.setFuente(fuente);
    return this;
  }

  seleccionarGabinete(disponibles: Componente[]): this {
    const gabinete = this.seleccionarGabineteCompatible(disponibles);
    if (gabinete) this.setGabinete(gabinete);
    return this;
  }

  seleccionarRefrigeracion(disponibles: Componente[]): this {
    // Gaming: AIO 360mm preferido
    const opciones = this.filtrarPorProposito(disponibles, "refrigeracion");
    const aio360 = opciones.filter((r) => r.especificaciones.tamaño === "360mm");
    const mejor = aio360[0] ?? this.seleccionarMejor(disponibles, "refrigeracion");
    if (mejor) this.setRefrigeracion(mejor);
    return this;
  }
}

// =====================================================================
// BUILDER CONCRETO 2: PCOficinaBuilder
// =====================================================================

export class PCOficinaBuilder extends ComputadoraBuilder {
  protected inicializar(): void {
    this.computadora.nombre = "PC Oficina";
    this.computadora.tipo = "oficina";
  }

  getTipo() { return "PC Oficina"; }
  getProposito(): TipoPropósito { return "oficina"; }
  getDescripcion() { return "Productividad eficiente para trabajo diario con bajo consumo"; }
  getIcono() { return "Briefcase"; }
  getColor() { return "#22c55e"; }

  seleccionarCPU(disponibles: Componente[]): this {
    // Oficina: CPU económico y eficiente
    const mejor = this.seleccionarEconomico(disponibles, "cpu");
    if (mejor) this.setCPU(mejor);
    return this;
  }

  seleccionarMotherboard(disponibles: Componente[]): this {
    const mobo = this.seleccionarMotherboardCompatible(disponibles);
    if (mobo) this.setMotherboard(mobo);
    return this;
  }

  seleccionarRAM(disponibles: Componente[]): this {
    const mobo = this.computadora.getParte("motherboard");
    const tiposRAM = mobo?.compatibilidad.tiposRAM ?? ["DDR4"];
    const opciones = this.filtrarPorTipo(disponibles, "ram")
      .filter((r) => tiposRAM.includes(r.especificaciones.tipo as string) && r.propositos.includes("oficina"));
    const mejor = this.ordenarPorPrecioAsc(opciones)[0];
    if (mejor) this.setRAM(mejor);
    return this;
  }

  seleccionarGPU(disponibles: Componente[]): this {
    // Oficina: Sin GPU dedicada (integrada)
    const integrada = disponibles.find((c) => c.tipo === "gpu" && c.precio === 0);
    if (integrada) this.setGPU(integrada);
    return this;
  }

  seleccionarAlmacenamiento(disponibles: Componente[]): this {
    const mejor = this.seleccionarEconomico(disponibles, "almacenamiento");
    if (mejor) this.setAlmacenamiento(mejor);
    return this;
  }

  seleccionarFuente(disponibles: Componente[]): this {
    const fuente = this.seleccionarFuenteAdecuada(disponibles) ?? this.seleccionarEconomico(disponibles, "fuente");
    if (fuente) this.setFuente(fuente);
    return this;
  }

  seleccionarGabinete(disponibles: Componente[]): this {
    const gabinete = this.seleccionarGabineteCompatible(disponibles) ?? this.seleccionarEconomico(disponibles, "gabinete");
    if (gabinete) this.setGabinete(gabinete);
    return this;
  }

  seleccionarRefrigeracion(disponibles: Componente[]): this {
    // Oficina: Stock cooler o económico, silencioso
    const opciones = this.filtrarPorProposito(disponibles, "refrigeracion");
    const silencioso = opciones.filter((r) => (r.especificaciones.ruido as string)?.includes("24") || r.precio === 0);
    const mejor = this.ordenarPorPrecioAsc(silencioso)[0] ?? this.seleccionarEconomico(disponibles, "refrigeracion");
    if (mejor) this.setRefrigeracion(mejor);
    return this;
  }
}

// =====================================================================
// BUILDER CONCRETO 3: PCStreamingBuilder
// =====================================================================

export class PCStreamingBuilder extends ComputadoraBuilder {
  protected inicializar(): void {
    this.computadora.nombre = "PC Streaming";
    this.computadora.tipo = "streaming";
  }

  getTipo() { return "PC Streaming"; }
  getProposito(): TipoPropósito { return "streaming"; }
  getDescripcion() { return "Juega y transmite simultáneamente con múltiples núcleos"; }
  getIcono() { return "Radio"; }
  getColor() { return "#a855f7"; }

  seleccionarCPU(disponibles: Componente[]): this {
    // Streaming: CPU con muchos núcleos (AMD preferido por SMT/hyperthreading OBS)
    const opciones = this.filtrarPorProposito(disponibles, "cpu");
    const multiCore = [...opciones].sort((a, b) => {
      const aScore = (a.marca === "AMD" ? 50 : 0) + a.precio;
      const bScore = (b.marca === "AMD" ? 50 : 0) + b.precio;
      return bScore - aScore;
    });
    if (multiCore[0]) this.setCPU(multiCore[0]);
    return this;
  }

  seleccionarMotherboard(disponibles: Componente[]): this {
    const mobo = this.seleccionarMotherboardCompatible(disponibles);
    if (mobo) this.setMotherboard(mobo);
    return this;
  }

  seleccionarRAM(disponibles: Componente[]): this {
    // Streaming: 32GB DDR5 para OBS + juego simultáneo
    const mobo = this.computadora.getParte("motherboard");
    const tiposRAM = mobo?.compatibilidad.tiposRAM ?? ["DDR5"];
    const opciones = this.filtrarPorTipo(disponibles, "ram")
      .filter((r) => tiposRAM.includes(r.especificaciones.tipo as string) && r.propositos.includes("streaming"));
    const ram32 = opciones.find((r) => parseInt(r.especificaciones.capacidad as string) >= 32);
    const mejor = ram32 ?? this.ordenarPorPrecioDesc(opciones)[0];
    if (mejor) this.setRAM(mejor);
    return this;
  }

  seleccionarGPU(disponibles: Componente[]): this {
    // Streaming: GPU con NVENC/AV1 encoding (NVIDIA preferido)
    const opciones = this.filtrarPorProposito(disponibles, "gpu");
    const nvidia = opciones.filter((g) => g.marca === "NVIDIA");
    const mejor = this.ordenarPorPrecioDesc(nvidia)[0] ?? this.seleccionarMejor(disponibles, "gpu");
    if (mejor) this.setGPU(mejor);
    return this;
  }

  seleccionarAlmacenamiento(disponibles: Componente[]): this {
    // Streaming: 2TB NVMe para grabaciones
    const opciones = this.filtrarPorProposito(disponibles, "almacenamiento");
    const grande = opciones.filter((s) => s.especificaciones.capacidad === "2TB");
    const mejor = this.ordenarPorPrecioAsc(grande)[0] ?? this.seleccionarMejor(disponibles, "almacenamiento");
    if (mejor) this.setAlmacenamiento(mejor);
    return this;
  }

  seleccionarFuente(disponibles: Componente[]): this {
    const fuente = this.seleccionarFuenteAdecuada(disponibles);
    if (fuente) this.setFuente(fuente);
    return this;
  }

  seleccionarGabinete(disponibles: Componente[]): this {
    const gabinete = this.seleccionarGabineteCompatible(disponibles);
    if (gabinete) this.setGabinete(gabinete);
    return this;
  }

  seleccionarRefrigeracion(disponibles: Componente[]): this {
    // Streaming: AIO 240mm (silencioso para el micrófono)
    const opciones = this.filtrarPorProposito(disponibles, "refrigeracion");
    const aio240 = opciones.filter((r) => r.especificaciones.tamaño === "240mm");
    const mejor = aio240[0] ?? this.seleccionarMejor(disponibles, "refrigeracion");
    if (mejor) this.setRefrigeracion(mejor);
    return this;
  }
}

// =====================================================================
// BUILDER CONCRETO 4: PCDisenoGraficoBuilder
// =====================================================================

export class PCDisenoGraficoBuilder extends ComputadoraBuilder {
  protected inicializar(): void {
    this.computadora.nombre = "PC Diseño Gráfico";
    this.computadora.tipo = "diseno";
  }

  getTipo() { return "PC Diseño Gráfico"; }
  getProposito(): TipoPropósito { return "diseno"; }
  getDescripcion() { return "Trabajo creativo con Adobe Suite, GPU con alta VRAM"; }
  getIcono() { return "Palette"; }
  getColor() { return "#f59e0b"; }

  seleccionarCPU(disponibles: Componente[]): this {
    const mejor = this.seleccionarMejor(disponibles, "cpu");
    if (mejor) this.setCPU(mejor);
    return this;
  }

  seleccionarMotherboard(disponibles: Componente[]): this {
    const mobo = this.seleccionarMotherboardCompatible(disponibles);
    if (mobo) this.setMotherboard(mobo);
    return this;
  }

  seleccionarRAM(disponibles: Componente[]): this {
    // Diseño: 32GB+ requerido para assets grandes
    const mobo = this.computadora.getParte("motherboard");
    const tiposRAM = mobo?.compatibilidad.tiposRAM ?? ["DDR5"];
    const opciones = this.filtrarPorTipo(disponibles, "ram")
      .filter((r) => tiposRAM.includes(r.especificaciones.tipo as string) && r.propositos.includes("diseno"));
    const ram32plus = opciones.filter((r) => parseInt(r.especificaciones.capacidad as string) >= 32);
    const mejor = this.ordenarPorPrecioDesc(ram32plus)[0] ?? this.ordenarPorPrecioDesc(opciones)[0];
    if (mejor) this.setRAM(mejor);
    return this;
  }

  seleccionarGPU(disponibles: Componente[]): this {
    // Diseño: Alta VRAM (16GB+), compatible con color accuracy
    const opciones = this.filtrarPorProposito(disponibles, "gpu");
    const altaVRAM = opciones.filter((g) => {
      const vram = g.especificaciones.vram as string;
      return vram?.includes("16GB") || vram?.includes("24GB");
    });
    const mejor = this.ordenarPorPrecioDesc(altaVRAM)[0] ?? this.seleccionarMejor(disponibles, "gpu");
    if (mejor) this.setGPU(mejor);
    return this;
  }

  seleccionarAlmacenamiento(disponibles: Componente[]): this {
    // Diseño: NVMe rápido + capacidad grande para proyectos
    const opciones = this.filtrarPorProposito(disponibles, "almacenamiento");
    const nvme2tb = opciones.filter((s) => s.especificaciones.capacidad === "2TB");
    const mejor = this.ordenarPorPrecioDesc(nvme2tb)[0] ?? this.seleccionarMejor(disponibles, "almacenamiento");
    if (mejor) this.setAlmacenamiento(mejor);
    return this;
  }

  seleccionarFuente(disponibles: Componente[]): this {
    const fuente = this.seleccionarFuenteAdecuada(disponibles);
    if (fuente) this.setFuente(fuente);
    return this;
  }

  seleccionarGabinete(disponibles: Componente[]): this {
    // Diseño: Case silencioso (Fractal Design preferido)
    const opciones = this.filtrarPorTipo(disponibles, "gabinete")
      .filter((g) => g.propositos.includes("diseno") || g.especificaciones.aislamiento);
    const mejor = this.ordenarPorPrecioDesc(opciones)[0] ?? this.seleccionarGabineteCompatible(disponibles);
    if (mejor) this.setGabinete(mejor);
    return this;
  }

  seleccionarRefrigeracion(disponibles: Componente[]): this {
    // Diseño: Silencioso (Noctua preferido)
    const opciones = this.filtrarPorProposito(disponibles, "refrigeracion");
    const silencioso = opciones.filter((r) => r.marca === "Noctua" || r.marca === "be quiet!");
    const mejor = silencioso[0] ?? this.seleccionarMejor(disponibles, "refrigeracion");
    if (mejor) this.setRefrigeracion(mejor);
    return this;
  }
}

// =====================================================================
// BUILDER CONCRETO 5: PCProgramacionBuilder
// =====================================================================

export class PCProgramacionBuilder extends ComputadoraBuilder {
  protected inicializar(): void {
    this.computadora.nombre = "PC Programación";
    this.computadora.tipo = "programacion";
  }

  getTipo() { return "PC Programación"; }
  getProposito(): TipoPropósito { return "programacion"; }
  getDescripcion() { return "Compilación rápida, VMs, contenedores Docker y desarrollo"; }
  getIcono() { return "Code2"; }
  getColor() { return "#06b6d4"; }

  seleccionarCPU(disponibles: Componente[]): this {
    // Programación: Muchos núcleos para compilación y VMs (AMD Ryzen preferido)
    const opciones = this.filtrarPorProposito(disponibles, "cpu");
    const amdFirst = [...opciones].sort((a, b) => {
      const aScore = (a.marca === "AMD" ? 100 : 0) + a.precio;
      const bScore = (b.marca === "AMD" ? 100 : 0) + b.precio;
      return bScore - aScore;
    });
    if (amdFirst[0]) this.setCPU(amdFirst[0]);
    return this;
  }

  seleccionarMotherboard(disponibles: Componente[]): this {
    const mobo = this.seleccionarMotherboardCompatible(disponibles);
    if (mobo) this.setMotherboard(mobo);
    return this;
  }

  seleccionarRAM(disponibles: Componente[]): this {
    // Programación: 32GB+ para VMs y contenedores
    const mobo = this.computadora.getParte("motherboard");
    const tiposRAM = mobo?.compatibilidad.tiposRAM ?? ["DDR5", "DDR4"];
    const opciones = this.filtrarPorTipo(disponibles, "ram")
      .filter((r) => tiposRAM.includes(r.especificaciones.tipo as string) && r.propositos.includes("programacion"));
    const ram32 = opciones.find((r) => parseInt(r.especificaciones.capacidad as string) >= 32);
    const mejor = ram32 ?? this.ordenarPorPrecioDesc(opciones)[0];
    if (mejor) this.setRAM(mejor);
    return this;
  }

  seleccionarGPU(disponibles: Componente[]): this {
    // Programación: GPU básica o integrada (salvo ML)
    const integrada = disponibles.find((c) => c.tipo === "gpu" && c.precio === 0);
    if (integrada) this.setGPU(integrada);
    return this;
  }

  seleccionarAlmacenamiento(disponibles: Componente[]): this {
    // Programación: NVMe rápido para builds y git
    const opciones = this.filtrarPorProposito(disponibles, "almacenamiento");
    const nvme = opciones.filter((s) => (s.especificaciones.tipo as string)?.includes("NVMe"));
    const mejor = this.ordenarPorPrecioDesc(nvme)[0] ?? this.seleccionarMejor(disponibles, "almacenamiento");
    if (mejor) this.setAlmacenamiento(mejor);
    return this;
  }

  seleccionarFuente(disponibles: Componente[]): this {
    const fuente = this.seleccionarFuenteAdecuada(disponibles) ?? this.seleccionarEconomico(disponibles, "fuente");
    if (fuente) this.setFuente(fuente);
    return this;
  }

  seleccionarGabinete(disponibles: Componente[]): this {
    const gabinete = this.seleccionarGabineteCompatible(disponibles);
    if (gabinete) this.setGabinete(gabinete);
    return this;
  }

  seleccionarRefrigeracion(disponibles: Componente[]): this {
    // Programación: Silencioso para concentración
    const opciones = this.filtrarPorProposito(disponibles, "refrigeracion");
    const silencioso = opciones.filter((r) => r.marca === "Noctua" || r.marca === "be quiet!");
    const mejor = silencioso[0] ?? this.seleccionarMejor(disponibles, "refrigeracion");
    if (mejor) this.setRefrigeracion(mejor);
    return this;
  }
}

// =====================================================================
// BUILDER CONCRETO 6: PCIABuilder (Inteligencia Artificial)
// =====================================================================

export class PCIABuilder extends ComputadoraBuilder {
  protected inicializar(): void {
    this.computadora.nombre = "PC IA y Machine Learning";
    this.computadora.tipo = "ia";
  }

  getTipo() { return "PC IA & Machine Learning"; }
  getProposito(): TipoPropósito { return "ia"; }
  getDescripcion() { return "Entrenamiento de modelos con CUDA, PyTorch y TensorFlow"; }
  getIcono() { return "Brain"; }
  getColor() { return "#ec4899"; }

  seleccionarCPU(disponibles: Componente[]): this {
    // IA: Muchos núcleos para preprocesamiento de datos
    const mejor = this.seleccionarMejor(disponibles, "cpu");
    if (mejor) this.setCPU(mejor);
    return this;
  }

  seleccionarMotherboard(disponibles: Componente[]): this {
    const mobo = this.seleccionarMotherboardCompatible(disponibles);
    if (mobo) this.setMotherboard(mobo);
    return this;
  }

  seleccionarRAM(disponibles: Componente[]): this {
    // IA: 64GB DDR5 para datasets grandes
    const mobo = this.computadora.getParte("motherboard");
    const tiposRAM = mobo?.compatibilidad.tiposRAM ?? ["DDR5"];
    const opciones = this.filtrarPorTipo(disponibles, "ram")
      .filter((r) => tiposRAM.includes(r.especificaciones.tipo as string) && r.propositos.includes("ia"));
    const ram64 = opciones.find((r) => parseInt(r.especificaciones.capacidad as string) >= 64);
    const mejor = ram64 ?? this.ordenarPorPrecioDesc(opciones)[0];
    if (mejor) this.setRAM(mejor);
    return this;
  }

  seleccionarGPU(disponibles: Componente[]): this {
    // IA: RTX 4090 para máxima VRAM y rendimiento CUDA
    const opciones = this.filtrarPorProposito(disponibles, "gpu");
    const nvidiaTop = opciones.filter((g) => g.marca === "NVIDIA");
    const mejor = this.ordenarPorPrecioDesc(nvidiaTop)[0] ?? this.seleccionarMejor(disponibles, "gpu");
    if (mejor) this.setGPU(mejor);
    return this;
  }

  seleccionarAlmacenamiento(disponibles: Componente[]): this {
    // IA: NVMe grande para datasets + HDD adicional
    const opciones = this.filtrarPorProposito(disponibles, "almacenamiento");
    const nvmeLarge = opciones.filter((s) => (s.especificaciones.tipo as string)?.includes("NVMe") && s.especificaciones.capacidad === "2TB");
    const mejor = nvmeLarge[0] ?? this.seleccionarMejor(disponibles, "almacenamiento");
    if (mejor) this.setAlmacenamiento(mejor);
    return this;
  }

  seleccionarFuente(disponibles: Componente[]): this {
    // IA: PSU de alta potencia (RTX 4090 + CPU consume mucho)
    const opciones = this.filtrarPorProposito(disponibles, "fuente");
    const alta = opciones.filter((f) => (f.compatibilidad.potenciaMaxima ?? 0) >= 1000);
    const mejor = this.ordenarPorPrecioDesc(alta)[0] ?? this.seleccionarFuenteAdecuada(disponibles);
    if (mejor) this.setFuente(mejor);
    return this;
  }

  seleccionarGabinete(disponibles: Componente[]): this {
    // IA: Buen airflow para largas sesiones de entrenamiento
    const gabinete = this.seleccionarGabineteCompatible(disponibles);
    if (gabinete) this.setGabinete(gabinete);
    return this;
  }

  seleccionarRefrigeracion(disponibles: Componente[]): this {
    // IA: AIO 360mm para sesiones largas de entrenamiento
    const opciones = this.filtrarPorProposito(disponibles, "refrigeracion");
    const aio360 = opciones.filter((r) => r.especificaciones.tamaño === "360mm");
    const mejor = aio360[0] ?? this.seleccionarMejor(disponibles, "refrigeracion");
    if (mejor) this.setRefrigeracion(mejor);
    return this;
  }
}

// =====================================================================
// BUILDER CONCRETO 7: PCRenderizadoBuilder
// =====================================================================

export class PCRenderizadoBuilder extends ComputadoraBuilder {
  protected inicializar(): void {
    this.computadora.nombre = "PC Renderizado 3D";
    this.computadora.tipo = "renderizado";
  }

  getTipo() { return "PC Renderizado 3D"; }
  getProposito(): TipoPropósito { return "renderizado"; }
  getDescripcion() { return "Renderizado 3D, animación y efectos visuales de alta calidad"; }
  getIcono() { return "Box"; }
  getColor() { return "#f97316"; }

  seleccionarCPU(disponibles: Componente[]): this {
    // Renderizado: Máximos núcleos (Blender, Cinema 4D usan CPU masivamente)
    const opciones = this.filtrarPorProposito(disponibles, "cpu");
    const maxNucleos = [...opciones].sort((a, b) => b.precio - a.precio);
    if (maxNucleos[0]) this.setCPU(maxNucleos[0]);
    return this;
  }

  seleccionarMotherboard(disponibles: Componente[]): this {
    const mobo = this.seleccionarMotherboardCompatible(disponibles);
    if (mobo) this.setMotherboard(mobo);
    return this;
  }

  seleccionarRAM(disponibles: Componente[]): this {
    // Renderizado: 64GB para escenas complejas
    const mobo = this.computadora.getParte("motherboard");
    const tiposRAM = mobo?.compatibilidad.tiposRAM ?? ["DDR5"];
    const opciones = this.filtrarPorTipo(disponibles, "ram")
      .filter((r) => tiposRAM.includes(r.especificaciones.tipo as string) && r.propositos.includes("renderizado"));
    const ram64 = opciones.find((r) => parseInt(r.especificaciones.capacidad as string) >= 64);
    const mejor = ram64 ?? this.ordenarPorPrecioDesc(opciones)[0];
    if (mejor) this.setRAM(mejor);
    return this;
  }

  seleccionarGPU(disponibles: Componente[]): this {
    // Renderizado: Alta VRAM para GPU rendering
    const opciones = this.filtrarPorProposito(disponibles, "gpu");
    const altaVRAM = opciones.filter((g) => {
      const vram = g.especificaciones.vram as string;
      return vram?.includes("24GB");
    });
    const mejor = this.ordenarPorPrecioDesc(altaVRAM)[0] ?? this.seleccionarMejor(disponibles, "gpu");
    if (mejor) this.setGPU(mejor);
    return this;
  }

  seleccionarAlmacenamiento(disponibles: Componente[]): this {
    // Renderizado: NVMe rápido + HDD para archivos grandes
    const opciones = this.filtrarPorProposito(disponibles, "almacenamiento");
    const nvme2tb = opciones.filter((s) => s.especificaciones.capacidad === "2TB" && (s.especificaciones.tipo as string)?.includes("NVMe"));
    const mejor = nvme2tb[0] ?? this.seleccionarMejor(disponibles, "almacenamiento");
    if (mejor) this.setAlmacenamiento(mejor);
    return this;
  }

  seleccionarFuente(disponibles: Componente[]): this {
    const fuente = this.seleccionarFuenteAdecuada(disponibles);
    if (fuente) this.setFuente(fuente);
    return this;
  }

  seleccionarGabinete(disponibles: Componente[]): this {
    const gabinete = this.seleccionarGabineteCompatible(disponibles);
    if (gabinete) this.setGabinete(gabinete);
    return this;
  }

  seleccionarRefrigeracion(disponibles: Componente[]): this {
    // Renderizado: AIO grande para largas sesiones
    const opciones = this.filtrarPorProposito(disponibles, "refrigeracion");
    const aio = opciones.filter((r) => (r.especificaciones.tipo as string)?.includes("AIO"));
    const mejor = this.ordenarPorPrecioDesc(aio)[0] ?? this.seleccionarMejor(disponibles, "refrigeracion");
    if (mejor) this.setRefrigeracion(mejor);
    return this;
  }
}

// =====================================================================
// DIRECTOR: DirectorComputadora
// Orquesta el proceso de construcción en el orden correcto
// =====================================================================

export class DirectorComputadora {
  private builder: ComputadoraBuilder;

  constructor(builder: ComputadoraBuilder) {
    this.builder = builder;
  }

  setBuilder(builder: ComputadoraBuilder): void {
    this.builder = builder;
  }

  // Construye una PC completa con todos los componentes
  construirPCCompleta(componentes: Componente[]): Computadora {
    return this.builder
      .seleccionarCPU(componentes)           // 1. CPU define el socket
      .seleccionarMotherboard(componentes)   // 2. Motherboard compatible con CPU
      .seleccionarRAM(componentes)           // 3. RAM compatible con Motherboard
      .seleccionarGPU(componentes)           // 4. GPU según propósito
      .seleccionarAlmacenamiento(componentes) // 5. Almacenamiento
      .seleccionarFuente(componentes)        // 6. Fuente basada en CPU+GPU TDP
      .seleccionarGabinete(componentes)      // 7. Gabinete compatible con Motherboard
      .seleccionarRefrigeracion(componentes) // 8. Refrigeración según CPU/propósito
      .getResult();
  }

  // Construye solo con componentes esenciales (sin GPU ni refrigeración premium)
  construirPCBasica(componentes: Componente[]): Computadora {
    return this.builder
      .seleccionarCPU(componentes)
      .seleccionarMotherboard(componentes)
      .seleccionarRAM(componentes)
      .seleccionarAlmacenamiento(componentes)
      .seleccionarFuente(componentes)
      .seleccionarGabinete(componentes)
      .seleccionarRefrigeracion(componentes)
      .getResult();
  }
}

// =====================================================================
// FÁBRICA DE BUILDERS
// Devuelve el builder concreto según el tipo de PC
// =====================================================================

export function crearBuilder(tipo: TipoPropósito): ComputadoraBuilder {
  switch (tipo) {
    case "gaming":      return new PCGamerBuilder();
    case "oficina":     return new PCOficinaBuilder();
    case "streaming":   return new PCStreamingBuilder();
    case "diseno":      return new PCDisenoGraficoBuilder();
    case "programacion": return new PCProgramacionBuilder();
    case "ia":          return new PCIABuilder();
    case "renderizado": return new PCRenderizadoBuilder();
    default:            return new PCGamerBuilder();
  }
}

// Metadatos de los tipos de PC para la UI
export const TIPOS_PC = [
  { tipo: "gaming" as TipoPropósito, nombre: "PC Gamer", icono: "Gamepad2", color: "#00f5ff", descripcion: "Rendimiento máximo en juegos AAA" },
  { tipo: "oficina" as TipoPropósito, nombre: "PC Oficina", icono: "Briefcase", color: "#22c55e", descripcion: "Productividad y trabajo diario eficiente" },
  { tipo: "streaming" as TipoPropósito, nombre: "PC Streaming", icono: "Radio", color: "#a855f7", descripcion: "Juega y transmite simultáneamente" },
  { tipo: "diseno" as TipoPropósito, nombre: "Diseño Gráfico", icono: "Palette", color: "#f59e0b", descripcion: "Adobe Suite, alta VRAM y color accuracy" },
  { tipo: "programacion" as TipoPropósito, nombre: "Programación", icono: "Code2", color: "#06b6d4", descripcion: "Compilación rápida, VMs y Docker" },
  { tipo: "ia" as TipoPropósito, nombre: "IA & ML", icono: "Brain", color: "#ec4899", descripcion: "Entrenamiento con CUDA, PyTorch, TensorFlow" },
  { tipo: "renderizado" as TipoPropósito, nombre: "Renderizado 3D", icono: "Box", color: "#f97316", descripcion: "Blender, Cinema 4D, efectos visuales" },
];

export const NOMBRE_TIPOS: Record<TipoComponente, string> = {
  cpu: "Procesador (CPU)",
  gpu: "Tarjeta Gráfica (GPU)",
  ram: "Memoria RAM",
  motherboard: "Tarjeta Madre",
  almacenamiento: "Almacenamiento",
  fuente: "Fuente de Poder (PSU)",
  gabinete: "Gabinete",
  refrigeracion: "Refrigeración",
};

export const PASOS_WIZARD: TipoComponente[] = [
  "cpu",
  "motherboard",
  "ram",
  "gpu",
  "almacenamiento",
  "fuente",
  "gabinete",
  "refrigeracion",
];
