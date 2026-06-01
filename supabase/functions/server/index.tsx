import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as db from "./db.ts";
import { createClient } from "jsr:@supabase/supabase-js@2.49.0";

const app = new Hono();
const PREFIX = "/make-server-20f2e6d5";

app.use("*", logger(console.log));
app.use("/*", cors({
  origin: "*",
  allowHeaders: ["Content-Type", "Authorization"],
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  exposeHeaders: ["Content-Length"],
  maxAge: 600,
}));

function supabaseAdmin() {
  const url = Deno.env.get("BASE_URL") ?? Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("BASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) {
    console.error("[ADMIN CLIENT ERROR] Environment variables missing:", {
      BASE_URL: Boolean(Deno.env.get("BASE_URL")),
      SUPABASE_URL: Boolean(Deno.env.get("SUPABASE_URL")),
      BASE_SERVICE_ROLE_KEY: Boolean(Deno.env.get("BASE_SERVICE_ROLE_KEY")),
      SUPABASE_SERVICE_ROLE_KEY: Boolean(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")),
    });
    throw new Error("Supabase env vars missing. Configure BASE_URL or SUPABASE_URL and BASE_SERVICE_ROLE_KEY or SUPABASE_SERVICE_ROLE_KEY.");
  }
  return createClient(url, serviceKey);
}

async function getAuthUser(req: Request): Promise<{ id: string; email: string } | null> {
  const token = req.headers.get("Authorization")?.replace("Bearer ", "");
  if (!token) return null;
  const { data: { user }, error } = await supabaseAdmin().auth.getUser(token);
  if (error || !user) return null;
  return { id: user.id, email: user.email! };
}

async function isAdmin(userId: string): Promise<boolean> {
  const u = await db.getUserById(userId);
  return u?.role === "admin";
}

app.get(`${PREFIX}/health`, (c) => c.json({ status: "ok", sistema: "SICOP-GAMER" }));

// SIGNUP
app.post(`${PREFIX}/auth/signup`, async (c) => {
  try {
    const { nombre, email, password } = await c.req.json();
    const { data, error } = await supabaseAdmin().auth.admin.createUser({
      email, password, user_metadata: { nombre }, email_confirm: true,
    });
    if (error) return c.json({ error: `Error al registrar usuario: ${error.message}` }, 400);
    const existingUsers = await db.getAllUsers();
    const role = existingUsers.length === 0 ? "admin" : "user";
    const userData = { id: data.user.id, nombre, email, role, fecha_registro: new Date().toISOString() };
    await db.upsertUser(userData);
    return c.json({ success: true, user: { id: userData.id, nombre, email, role, fechaRegistro: userData.fecha_registro } });
  } catch (err) {
    console.log(`Error en signup: ${err}`);
    return c.json({ error: `Error inesperado en registro: ${err}` }, 500);
  }
});

// GET PROFILE
app.get(`${PREFIX}/auth/me`, async (c) => {
  const user = await getAuthUser(c.req.raw);
  if (!user) return c.json({ error: "No autorizado" }, 401);
  let userData = await db.getUserById(user.id);
  if (!userData) {
    const existing = await db.getAllUsers();
    const role = existing.length === 0 ? "admin" : "user";
    userData = { id: user.id, nombre: user.email, email: user.email, role, fecha_registro: new Date().toISOString() };
    await db.upsertUser(userData);
  }
  return c.json({ id: userData.id, nombre: userData.nombre, email: userData.email, role: userData.role, fechaRegistro: userData.fecha_registro });
});

// GET ALL COMPONENTS
app.get(`${PREFIX}/components`, async (c) => {
  await seedIfNeeded();
  const tipo = c.req.query("tipo");
  const proposito = c.req.query("proposito");
  const components = await db.getComponents(tipo, proposito);
  return c.json(components);
});

// CREATE COMPONENT (admin)
app.post(`${PREFIX}/components`, async (c) => {
  const user = await getAuthUser(c.req.raw);
  if (!user) return c.json({ error: "No autorizado" }, 401);
  if (!await isAdmin(user.id)) return c.json({ error: "Se requieren permisos de administrador" }, 403);
  const data = await c.req.json();
  const id = crypto.randomUUID();
  const component = { id, ...data };
  await db.upsertComponent(component);
  return c.json(component, 201);
});

// UPDATE COMPONENT (admin)
app.put(`${PREFIX}/components/:id`, async (c) => {
  const user = await getAuthUser(c.req.raw);
  if (!user) return c.json({ error: "No autorizado" }, 401);
  if (!await isAdmin(user.id)) return c.json({ error: "Se requieren permisos de administrador" }, 403);
  const id = c.req.param("id");
  const existing = await db.getComponentById(id);
  if (!existing) return c.json({ error: "Componente no encontrado" }, 404);
  const data = await c.req.json();
  const updated = { ...existing, ...data, id };
  await db.upsertComponent(updated);
  return c.json(updated);
});

// DELETE COMPONENT (admin)
app.delete(`${PREFIX}/components/:id`, async (c) => {
  const user = await getAuthUser(c.req.raw);
  if (!user) return c.json({ error: "No autorizado" }, 401);
  if (!await isAdmin(user.id)) return c.json({ error: "Se requieren permisos de administrador" }, 403);
  const id = c.req.param("id");
  await db.deleteComponent(id);
  return c.json({ success: true });
});

// GET USER CONFIGURATIONS
app.get(`${PREFIX}/configurations`, async (c) => {
  const user = await getAuthUser(c.req.raw);
  if (!user) return c.json({ error: "No autorizado" }, 401);
  const configs = await db.getConfigurationsByUserId(user.id);
  return c.json(configs);
});

// CREATE CONFIGURATION
app.post(`${PREFIX}/configurations`, async (c) => {
  const user = await getAuthUser(c.req.raw);
  if (!user) return c.json({ error: "No autorizado" }, 401);
  const data = await c.req.json();
  const id = crypto.randomUUID();
  const config = {
    id,
    user_id: user.id,
    data,
    tipo: data.tipo,
    precio_total: data.precioTotal,
    fecha_creacion: new Date().toISOString(),
  };
  await db.upsertConfiguration(config);
  return c.json(config, 201);
});

// DELETE CONFIGURATION
app.delete(`${PREFIX}/configurations/:id`, async (c) => {
  const user = await getAuthUser(c.req.raw);
  if (!user) return c.json({ error: "No autorizado" }, 401);
  const id = c.req.param("id");
  const config = await db.getConfigurationById(id);
  if (!config) {
    return c.json({ error: "Configuración no encontrada" }, 404);
  }
  if (config.userId !== user.id && !await isAdmin(user.id)) {
    return c.json({ error: "No autorizado" }, 403);
  }
  await db.deleteConfiguration(id);
  return c.json({ success: true });
});

// ADMIN: All users
app.get(`${PREFIX}/admin/users`, async (c) => {
  const user = await getAuthUser(c.req.raw);
  if (!user) return c.json({ error: "No autorizado" }, 401);
  if (!await isAdmin(user.id)) return c.json({ error: "Se requieren permisos de administrador" }, 403);
  const users = await db.getAllUsers();
  return c.json(users);
});

// ADMIN: Update user role
app.put(`${PREFIX}/admin/users/:id/role`, async (c) => {
  const user = await getAuthUser(c.req.raw);
  if (!user) return c.json({ error: "No autorizado" }, 401);
  if (!await isAdmin(user.id)) return c.json({ error: "Se requieren permisos de administrador" }, 403);
  const id = c.req.param("id");
  const { role } = await c.req.json();
  const userData = await db.getUserById(id);
  if (!userData) return c.json({ error: "Usuario no encontrado" }, 404);
  await db.upsertUser({ ...userData, role });
  return c.json({ success: true });
});

// ADMIN: Stats
app.get(`${PREFIX}/admin/stats`, async (c) => {
  const user = await getAuthUser(c.req.raw);
  if (!user) return c.json({ error: "No autorizado" }, 401);
  if (!await isAdmin(user.id)) return c.json({ error: "Se requieren permisos de administrador" }, 403);
  const [users, components, configs] = await Promise.all([
    db.getAllUsers(),
    db.getComponents(),
    db.getAllConfigurations(),
  ]);
  const configsByType = configs.reduce((acc: any, cfg: any) => {
    if (cfg?.tipo) acc[cfg.tipo] = (acc[cfg.tipo] || 0) + 1;
    return acc;
  }, {});
  const componentsByType = components.reduce((acc: any, comp: any) => {
    if (comp?.tipo) acc[comp.tipo] = (acc[comp.tipo] || 0) + 1;
    return acc;
  }, {});
  const totalRevenue = configs.reduce((sum: number, cfg: any) => sum + (cfg?.precioTotal || 0), 0);
  return c.json({
    totalUsuarios: users.length,
    totalConfiguraciones: configs.length,
    totalComponentes: components.length,
    configuracionesPorTipo: configsByType,
    componentesPorTipo: componentsByType,
    valorTotalConfigurado: totalRevenue,
  });
});

// ADMIN: All configurations
app.get(`${PREFIX}/admin/configurations`, async (c) => {
  const user = await getAuthUser(c.req.raw);
  if (!user) return c.json({ error: "No autorizado" }, 401);
  if (!await isAdmin(user.id)) return c.json({ error: "Se requieren permisos de administrador" }, 403);
  const configs = await db.getAllConfigurations();
  return c.json(configs);
});

// ADMIN: Reset seed
app.post(`${PREFIX}/admin/reseed`, async (c) => {
  const user = await getAuthUser(c.req.raw);
  if (!user) return c.json({ error: "No autorizado" }, 401);
  if (!await isAdmin(user.id)) return c.json({ error: "Se requieren permisos de administrador" }, 403);
  await db.resetComponents(getDefaultComponents());
  return c.json({ success: true, message: "Componentes actualizados exitosamente" });
});

// ===================== SEED DATA =====================
let seedDone = false;

async function seedIfNeeded() {
  if (seedDone) return;
  console.log("Inicializando componentes SICOP-GAMER...");
  await db.seedComponentsIfEmpty(getDefaultComponents());
  seedDone = true;
  console.log("Componentes inicializados.");
}

function getDefaultComponents() {
  return [
    // CPUs
    { id: "cpu-001", tipo: "cpu", nombre: "Intel Core i9-14900K", marca: "Intel", precio: 589, stock: 15,
      especificaciones: { nucleos: "24 (8P+16E)", frecuencia: "3.2/6.0GHz", socket: "LGA1700", tdp: "125W", tecnologia: "Intel 7 (10nm)", generacion: "14a Gen" },
      compatibilidad: { socket: "LGA1700", potenciaRequerida: 125 },
      propositos: ["gaming", "streaming", "ia", "renderizado"] },
    { id: "cpu-002", tipo: "cpu", nombre: "Intel Core i7-14700K", marca: "Intel", precio: 409, stock: 20,
      especificaciones: { nucleos: "20 (8P+12E)", frecuencia: "3.4/5.6GHz", socket: "LGA1700", tdp: "125W", tecnologia: "Intel 7 (10nm)", generacion: "14a Gen" },
      compatibilidad: { socket: "LGA1700", potenciaRequerida: 125 },
      propositos: ["gaming", "streaming", "programacion"] },
    { id: "cpu-003", tipo: "cpu", nombre: "Intel Core i5-14600K", marca: "Intel", precio: 319, stock: 25,
      especificaciones: { nucleos: "14 (6P+8E)", frecuencia: "3.5/5.3GHz", socket: "LGA1700", tdp: "125W", tecnologia: "Intel 7 (10nm)", generacion: "14a Gen" },
      compatibilidad: { socket: "LGA1700", potenciaRequerida: 125 },
      propositos: ["gaming", "streaming"] },
    { id: "cpu-004", tipo: "cpu", nombre: "Intel Core i3-12100F", marca: "Intel", precio: 99, stock: 30,
      especificaciones: { nucleos: "4 (4P)", frecuencia: "3.3/4.3GHz", socket: "LGA1700", tdp: "58W", tecnologia: "Intel 7 (10nm)", generacion: "12a Gen" },
      compatibilidad: { socket: "LGA1700", potenciaRequerida: 58 },
      propositos: ["oficina"] },
    { id: "cpu-005", tipo: "cpu", nombre: "AMD Ryzen 9 7950X", marca: "AMD", precio: 699, stock: 10,
      especificaciones: { nucleos: "16", frecuencia: "4.5/5.7GHz", socket: "AM5", tdp: "170W", tecnologia: "5nm TSMC", generacion: "Zen 4" },
      compatibilidad: { socket: "AM5", potenciaRequerida: 170 },
      propositos: ["ia", "renderizado", "diseno", "programacion"] },
    { id: "cpu-006", tipo: "cpu", nombre: "AMD Ryzen 9 7900X", marca: "AMD", precio: 449, stock: 12,
      especificaciones: { nucleos: "12", frecuencia: "4.7/5.6GHz", socket: "AM5", tdp: "170W", tecnologia: "5nm TSMC", generacion: "Zen 4" },
      compatibilidad: { socket: "AM5", potenciaRequerida: 170 },
      propositos: ["renderizado", "streaming", "ia"] },
    { id: "cpu-007", tipo: "cpu", nombre: "AMD Ryzen 7 7700X", marca: "AMD", precio: 399, stock: 20,
      especificaciones: { nucleos: "8", frecuencia: "4.5/5.4GHz", socket: "AM5", tdp: "105W", tecnologia: "5nm TSMC", generacion: "Zen 4" },
      compatibilidad: { socket: "AM5", potenciaRequerida: 105 },
      propositos: ["gaming", "programacion", "diseno"] },
    { id: "cpu-008", tipo: "cpu", nombre: "AMD Ryzen 5 7600X", marca: "AMD", precio: 249, stock: 25,
      especificaciones: { nucleos: "6", frecuencia: "4.7/5.3GHz", socket: "AM5", tdp: "105W", tecnologia: "5nm TSMC", generacion: "Zen 4" },
      compatibilidad: { socket: "AM5", potenciaRequerida: 105 },
      propositos: ["gaming", "oficina", "streaming"] },
    { id: "cpu-009", tipo: "cpu", nombre: "AMD Ryzen 5 5600X", marca: "AMD", precio: 179, stock: 20,
      especificaciones: { nucleos: "6", frecuencia: "3.7/4.6GHz", socket: "AM4", tdp: "65W", tecnologia: "7nm TSMC", generacion: "Zen 3" },
      compatibilidad: { socket: "AM4", potenciaRequerida: 65 },
      propositos: ["gaming", "oficina"] },

    // GPUs
    { id: "gpu-001", tipo: "gpu", nombre: "NVIDIA GeForce RTX 4090", marca: "NVIDIA", precio: 1599, stock: 5,
      especificaciones: { vram: "24GB GDDR6X", frecuencia: "2235/2520MHz", cuda: "16384 CUDA", tdp: "450W", interfaz: "PCIe 4.0 x16" },
      compatibilidad: { potenciaRequerida: 450 },
      propositos: ["gaming", "ia", "renderizado"] },
    { id: "gpu-002", tipo: "gpu", nombre: "NVIDIA GeForce RTX 4080 Super", marca: "NVIDIA", precio: 999, stock: 8,
      especificaciones: { vram: "16GB GDDR6X", frecuencia: "2295/2550MHz", cuda: "10240 CUDA", tdp: "320W", interfaz: "PCIe 4.0 x16" },
      compatibilidad: { potenciaRequerida: 320 },
      propositos: ["gaming", "streaming", "diseno", "renderizado"] },
    { id: "gpu-003", tipo: "gpu", nombre: "NVIDIA GeForce RTX 4070 Ti Super", marca: "NVIDIA", precio: 799, stock: 10,
      especificaciones: { vram: "16GB GDDR6X", frecuencia: "2340/2610MHz", cuda: "8448 CUDA", tdp: "285W", interfaz: "PCIe 4.0 x16" },
      compatibilidad: { potenciaRequerida: 285 },
      propositos: ["gaming", "streaming", "diseno"] },
    { id: "gpu-004", tipo: "gpu", nombre: "NVIDIA GeForce RTX 4070 Super", marca: "NVIDIA", precio: 599, stock: 15,
      especificaciones: { vram: "12GB GDDR6X", frecuencia: "1980/2475MHz", cuda: "7168 CUDA", tdp: "220W", interfaz: "PCIe 4.0 x16" },
      compatibilidad: { potenciaRequerida: 220 },
      propositos: ["gaming", "streaming"] },
    { id: "gpu-005", tipo: "gpu", nombre: "NVIDIA GeForce RTX 4060 Ti 16GB", marca: "NVIDIA", precio: 399, stock: 20,
      especificaciones: { vram: "16GB GDDR6", frecuencia: "2310/2535MHz", cuda: "4352 CUDA", tdp: "165W", interfaz: "PCIe 4.0 x16" },
      compatibilidad: { potenciaRequerida: 165 },
      propositos: ["gaming", "streaming"] },
    { id: "gpu-006", tipo: "gpu", nombre: "NVIDIA GeForce RTX 4060", marca: "NVIDIA", precio: 299, stock: 25,
      especificaciones: { vram: "8GB GDDR6", frecuencia: "1830/2460MHz", cuda: "3072 CUDA", tdp: "115W", interfaz: "PCIe 4.0 x16" },
      compatibilidad: { potenciaRequerida: 115 },
      propositos: ["gaming"] },
    { id: "gpu-007", tipo: "gpu", nombre: "AMD Radeon RX 7900 XTX", marca: "AMD", precio: 899, stock: 8,
      especificaciones: { vram: "24GB GDDR6", frecuencia: "1855/2500MHz", compute: "96 CUs", tdp: "355W", interfaz: "PCIe 4.0 x16" },
      compatibilidad: { potenciaRequerida: 355 },
      propositos: ["gaming", "diseno", "renderizado"] },
    { id: "gpu-008", tipo: "gpu", nombre: "AMD Radeon RX 7800 XT", marca: "AMD", precio: 499, stock: 12,
      especificaciones: { vram: "16GB GDDR6", frecuencia: "1295/2430MHz", compute: "60 CUs", tdp: "263W", interfaz: "PCIe 4.0 x16" },
      compatibilidad: { potenciaRequerida: 263 },
      propositos: ["gaming", "diseno"] },
    { id: "gpu-009", tipo: "gpu", nombre: "AMD Radeon RX 6600", marca: "AMD", precio: 229, stock: 20,
      especificaciones: { vram: "8GB GDDR6", frecuencia: "1626/2491MHz", compute: "28 CUs", tdp: "132W", interfaz: "PCIe 4.0 x8" },
      compatibilidad: { potenciaRequerida: 132 },
      propositos: ["gaming"] },
    { id: "gpu-010", tipo: "gpu", nombre: "Gráficos Integrados (Sin GPU dedicada)", marca: "-", precio: 0, stock: 999,
      especificaciones: { vram: "Compartida con RAM", tipo: "Integrada", tdp: "0W" },
      compatibilidad: { potenciaRequerida: 0 },
      propositos: ["oficina", "programacion"] },

    // RAMs
    { id: "ram-001", tipo: "ram", nombre: "G.Skill Trident Z5 64GB DDR5-6000", marca: "G.Skill", precio: 289, stock: 10,
      especificaciones: { capacidad: "64", tipo: "DDR5", velocidad: "6000MHz", latencia: "CL30", formato: "2x 32GB DIMM" },
      compatibilidad: {}, propositos: ["ia", "renderizado", "diseno", "programacion"] },
    { id: "ram-002", tipo: "ram", nombre: "Corsair Vengeance 32GB DDR5-6000", marca: "Corsair", precio: 139, stock: 20,
      especificaciones: { capacidad: "32", tipo: "DDR5", velocidad: "6000MHz", latencia: "CL30", formato: "2x 16GB DIMM" },
      compatibilidad: {}, propositos: ["gaming", "streaming", "diseno"] },
    { id: "ram-003", tipo: "ram", nombre: "Kingston Fury Beast 16GB DDR5-5200", marca: "Kingston", precio: 69, stock: 30,
      especificaciones: { capacidad: "16", tipo: "DDR5", velocidad: "5200MHz", latencia: "CL40", formato: "2x 8GB DIMM" },
      compatibilidad: {}, propositos: ["gaming", "oficina", "streaming"] },
    { id: "ram-004", tipo: "ram", nombre: "Corsair Vengeance LPX 32GB DDR4-3600", marca: "Corsair", precio: 79, stock: 20,
      especificaciones: { capacidad: "32", tipo: "DDR4", velocidad: "3600MHz", latencia: "CL18", formato: "2x 16GB DIMM" },
      compatibilidad: {}, propositos: ["programacion", "ia", "gaming"] },
    { id: "ram-005", tipo: "ram", nombre: "Kingston 16GB DDR4-3200", marca: "Kingston", precio: 44, stock: 30,
      especificaciones: { capacidad: "16", tipo: "DDR4", velocidad: "3200MHz", latencia: "CL22", formato: "2x 8GB DIMM" },
      compatibilidad: {}, propositos: ["oficina", "gaming"] },
    { id: "ram-006", tipo: "ram", nombre: "Kingston 8GB DDR4-3200", marca: "Kingston", precio: 24, stock: 30,
      especificaciones: { capacidad: "8", tipo: "DDR4", velocidad: "3200MHz", latencia: "CL22", formato: "1x 8GB DIMM" },
      compatibilidad: {}, propositos: ["oficina"] },

    // Motherboards LGA1700
    { id: "mobo-001", tipo: "motherboard", nombre: "ASUS ROG Maximus Z790 Hero", marca: "ASUS", precio: 599, stock: 5,
      especificaciones: { socket: "LGA1700", chipset: "Z790", formFactor: "ATX", ramSlots: "4", maxRAM: "192GB", redes: "2.5GbE + WiFi 6E", m2Slots: "5x M.2" },
      compatibilidad: { socket: "LGA1700", tiposRAM: ["DDR5"] },
      propositos: ["gaming", "streaming", "ia"] },
    { id: "mobo-002", tipo: "motherboard", nombre: "MSI MAG Z790 Tomahawk WiFi DDR5", marca: "MSI", precio: 279, stock: 12,
      especificaciones: { socket: "LGA1700", chipset: "Z790", formFactor: "ATX", ramSlots: "4", maxRAM: "192GB", redes: "2.5GbE + WiFi 6E", m2Slots: "4x M.2" },
      compatibilidad: { socket: "LGA1700", tiposRAM: ["DDR5"] },
      propositos: ["gaming", "streaming", "programacion"] },
    { id: "mobo-003", tipo: "motherboard", nombre: "MSI MAG Z790 Tomahawk WiFi DDR4", marca: "MSI", precio: 259, stock: 12,
      especificaciones: { socket: "LGA1700", chipset: "Z790", formFactor: "ATX", ramSlots: "4", maxRAM: "128GB", redes: "2.5GbE + WiFi 6E", m2Slots: "4x M.2" },
      compatibilidad: { socket: "LGA1700", tiposRAM: ["DDR4"] },
      propositos: ["gaming", "streaming", "programacion"] },
    { id: "mobo-004", tipo: "motherboard", nombre: "ASUS TUF Gaming B760M-Plus WiFi DDR5", marca: "ASUS", precio: 169, stock: 20,
      especificaciones: { socket: "LGA1700", chipset: "B760", formFactor: "mATX", ramSlots: "4", maxRAM: "128GB", redes: "2.5GbE + WiFi 6", m2Slots: "2x M.2" },
      compatibilidad: { socket: "LGA1700", tiposRAM: ["DDR5"] },
      propositos: ["gaming", "oficina"] },
    { id: "mobo-005", tipo: "motherboard", nombre: "ASRock B660M Pro RS DDR4", marca: "ASRock", precio: 119, stock: 25,
      especificaciones: { socket: "LGA1700", chipset: "B660", formFactor: "mATX", ramSlots: "4", maxRAM: "128GB", redes: "1GbE", m2Slots: "2x M.2" },
      compatibilidad: { socket: "LGA1700", tiposRAM: ["DDR4"] },
      propositos: ["oficina"] },

    // Motherboards AM5
    { id: "mobo-006", tipo: "motherboard", nombre: "ASUS ROG Crosshair X670E Hero", marca: "ASUS", precio: 599, stock: 5,
      especificaciones: { socket: "AM5", chipset: "X670E", formFactor: "ATX", ramSlots: "4", maxRAM: "256GB", redes: "10GbE + WiFi 6E", m2Slots: "5x M.2" },
      compatibilidad: { socket: "AM5", tiposRAM: ["DDR5"] },
      propositos: ["ia", "renderizado", "diseno"] },
    { id: "mobo-007", tipo: "motherboard", nombre: "MSI MAG B650 Tomahawk WiFi", marca: "MSI", precio: 219, stock: 15,
      especificaciones: { socket: "AM5", chipset: "B650", formFactor: "ATX", ramSlots: "4", maxRAM: "192GB", redes: "2.5GbE + WiFi 6E", m2Slots: "3x M.2" },
      compatibilidad: { socket: "AM5", tiposRAM: ["DDR5"] },
      propositos: ["gaming", "programacion", "diseno"] },
    { id: "mobo-008", tipo: "motherboard", nombre: "ASUS TUF Gaming B650M-Plus WiFi", marca: "ASUS", precio: 169, stock: 18,
      especificaciones: { socket: "AM5", chipset: "B650", formFactor: "mATX", ramSlots: "4", maxRAM: "128GB", redes: "2.5GbE + WiFi 6", m2Slots: "2x M.2" },
      compatibilidad: { socket: "AM5", tiposRAM: ["DDR5"] },
      propositos: ["gaming", "oficina", "streaming"] },

    // Motherboard AM4
    { id: "mobo-009", tipo: "motherboard", nombre: "MSI MAG B550 Tomahawk", marca: "MSI", precio: 169, stock: 20,
      especificaciones: { socket: "AM4", chipset: "B550", formFactor: "ATX", ramSlots: "4", maxRAM: "128GB", redes: "2.5GbE", m2Slots: "2x M.2" },
      compatibilidad: { socket: "AM4", tiposRAM: ["DDR4"] },
      propositos: ["gaming", "oficina"] },
    { id: "mobo-010", tipo: "motherboard", nombre: "ASUS TUF Gaming B550M-Plus", marca: "ASUS", precio: 129, stock: 25,
      especificaciones: { socket: "AM4", chipset: "B550", formFactor: "mATX", ramSlots: "4", maxRAM: "128GB", redes: "2.5GbE", m2Slots: "2x M.2" },
      compatibilidad: { socket: "AM4", tiposRAM: ["DDR4"] },
      propositos: ["oficina", "gaming"] },

    // Storage
    { id: "sto-001", tipo: "almacenamiento", nombre: "Samsung 990 Pro 2TB NVMe PCIe 4.0", marca: "Samsung", precio: 189, stock: 20,
      especificaciones: { capacidad: "2TB", tipo: "NVMe PCIe 4.0", lectura: "7450MB/s", escritura: "6900MB/s", formato: "M.2 2280" },
      compatibilidad: {}, propositos: ["gaming", "ia", "renderizado", "diseno"] },
    { id: "sto-002", tipo: "almacenamiento", nombre: "WD Black SN850X 2TB NVMe PCIe 4.0", marca: "Western Digital", precio: 169, stock: 15,
      especificaciones: { capacidad: "2TB", tipo: "NVMe PCIe 4.0", lectura: "7300MB/s", escritura: "6600MB/s", formato: "M.2 2280" },
      compatibilidad: {}, propositos: ["gaming", "streaming", "diseno"] },
    { id: "sto-003", tipo: "almacenamiento", nombre: "Samsung 990 Pro 1TB NVMe PCIe 4.0", marca: "Samsung", precio: 109, stock: 25,
      especificaciones: { capacidad: "1TB", tipo: "NVMe PCIe 4.0", lectura: "7450MB/s", escritura: "6900MB/s", formato: "M.2 2280" },
      compatibilidad: {}, propositos: ["gaming", "streaming", "programacion"] },
    { id: "sto-004", tipo: "almacenamiento", nombre: "Seagate Barracuda 4TB HDD", marca: "Seagate", precio: 79, stock: 30,
      especificaciones: { capacidad: "4TB", tipo: "HDD SATA 7200RPM", lectura: "190MB/s", escritura: "190MB/s", formato: "3.5 pulgadas" },
      compatibilidad: {}, propositos: ["renderizado", "streaming", "ia"] },
    { id: "sto-005", tipo: "almacenamiento", nombre: "Crucial P3 Plus 1TB NVMe PCIe 3.0", marca: "Crucial", precio: 64, stock: 30,
      especificaciones: { capacidad: "1TB", tipo: "NVMe PCIe 3.0", lectura: "5000MB/s", escritura: "3600MB/s", formato: "M.2 2280" },
      compatibilidad: {}, propositos: ["oficina", "programacion", "gaming"] },
    { id: "sto-006", tipo: "almacenamiento", nombre: "Kingston A400 960GB SATA SSD", marca: "Kingston", precio: 54, stock: 30,
      especificaciones: { capacidad: "960GB", tipo: "SATA SSD", lectura: "500MB/s", escritura: "450MB/s", formato: "2.5 pulgadas" },
      compatibilidad: {}, propositos: ["oficina"] },

    // PSU
    { id: "psu-001", tipo: "fuente", nombre: "Corsair HX1200 1200W 80+ Platinum", marca: "Corsair", precio: 249, stock: 10,
      especificaciones: { potencia: "1200W", certificacion: "80+ Platinum", modular: "Completamente Modular", garantia: "10 años" },
      compatibilidad: { potenciaMaxima: 1200 }, propositos: ["ia", "gaming", "renderizado"] },
    { id: "psu-002", tipo: "fuente", nombre: "EVGA SuperNOVA 1000W G6 80+ Gold", marca: "EVGA", precio: 179, stock: 12,
      especificaciones: { potencia: "1000W", certificacion: "80+ Gold", modular: "Completamente Modular", garantia: "10 años" },
      compatibilidad: { potenciaMaxima: 1000 }, propositos: ["gaming", "streaming", "diseno", "renderizado"] },
    { id: "psu-003", tipo: "fuente", nombre: "Seasonic Focus GX-850 850W 80+ Gold", marca: "Seasonic", precio: 149, stock: 15,
      especificaciones: { potencia: "850W", certificacion: "80+ Gold", modular: "Completamente Modular", garantia: "10 años" },
      compatibilidad: { potenciaMaxima: 850 }, propositos: ["gaming", "streaming", "programacion"] },
    { id: "psu-004", tipo: "fuente", nombre: "be quiet! Pure Power 11 650W 80+ Gold", marca: "be quiet!", precio: 99, stock: 20,
      especificaciones: { potencia: "650W", certificacion: "80+ Gold", modular: "Semi-Modular", garantia: "5 años" },
      compatibilidad: { potenciaMaxima: 650 }, propositos: ["oficina", "streaming", "programacion", "gaming"] },
    { id: "psu-005", tipo: "fuente", nombre: "Corsair CV550 550W 80+ Bronze", marca: "Corsair", precio: 59, stock: 25,
      especificaciones: { potencia: "550W", certificacion: "80+ Bronze", modular: "No Modular", garantia: "3 años" },
      compatibilidad: { potenciaMaxima: 550 }, propositos: ["oficina"] },

    // Cases
    { id: "case-001", tipo: "gabinete", nombre: "Lian Li O11 Dynamic EVO", marca: "Lian Li", precio: 169, stock: 10,
      especificaciones: { formato: "Mid Tower", formFactor: "ATX", soporta: "ATX, mATX, Mini-ITX", ventiladores: "3 incluidos", vidrio: "Templado Lateral" },
      compatibilidad: { formFactors: ["ATX", "mATX", "ITX"] }, propositos: ["gaming", "streaming", "ia", "renderizado"] },
    { id: "case-002", tipo: "gabinete", nombre: "NZXT H7 Flow RGB", marca: "NZXT", precio: 129, stock: 15,
      especificaciones: { formato: "Mid Tower", formFactor: "ATX", soporta: "ATX, mATX, Mini-ITX", ventiladores: "2 incluidos", vidrio: "Templado Lateral" },
      compatibilidad: { formFactors: ["ATX", "mATX", "ITX"] }, propositos: ["gaming", "streaming", "diseno"] },
    { id: "case-003", tipo: "gabinete", nombre: "Fractal Design Define 7", marca: "Fractal Design", precio: 179, stock: 10,
      especificaciones: { formato: "Mid Tower", formFactor: "ATX", soporta: "ATX, mATX, Mini-ITX", ventiladores: "3 incluidos", aislamiento: "Acústico Premium" },
      compatibilidad: { formFactors: ["ATX", "mATX", "ITX"] }, propositos: ["oficina", "programacion", "diseno", "renderizado"] },
    { id: "case-004", tipo: "gabinete", nombre: "Corsair 4000D Airflow", marca: "Corsair", precio: 104, stock: 20,
      especificaciones: { formato: "Mid Tower", formFactor: "ATX", soporta: "ATX, mATX", ventiladores: "2 incluidos", vidrio: "Templado Lateral" },
      compatibilidad: { formFactors: ["ATX", "mATX"] }, propositos: ["gaming", "oficina", "programacion"] },
    { id: "case-005", tipo: "gabinete", nombre: "Thermaltake Core V21 mATX", marca: "Thermaltake", precio: 74, stock: 20,
      especificaciones: { formato: "Micro Tower", formFactor: "mATX", soporta: "mATX, Mini-ITX", ventiladores: "1 incluido", vidrio: "Acrilico Lateral" },
      compatibilidad: { formFactors: ["mATX", "ITX"] }, propositos: ["oficina"] },

    // Cooling
    { id: "cool-001", tipo: "refrigeracion", nombre: "CORSAIR iCUE H150i Elite 360mm AIO", marca: "Corsair", precio: 189, stock: 10,
      especificaciones: { tipo: "AIO Liquida", tamaño: "360mm", ventiladores: "3x 120mm RGB", velocidadMax: "2000RPM", ruido: "37dBA max" },
      compatibilidad: {}, propositos: ["gaming", "ia", "streaming", "renderizado"] },
    { id: "cool-002", tipo: "refrigeracion", nombre: "NZXT Kraken Elite 240mm RGB AIO", marca: "NZXT", precio: 149, stock: 15,
      especificaciones: { tipo: "AIO Liquida", tamaño: "240mm", ventiladores: "2x 120mm RGB", velocidadMax: "2000RPM", ruido: "36dBA max" },
      compatibilidad: {}, propositos: ["gaming", "streaming", "diseno"] },
    { id: "cool-003", tipo: "refrigeracion", nombre: "Noctua NH-D15 chromax.black", marca: "Noctua", precio: 109, stock: 15,
      especificaciones: { tipo: "Aire Premium", altura: "165mm", ventiladores: "2x 150mm NF-A15", velocidadMax: "1500RPM", ruido: "24.6dBA max" },
      compatibilidad: {}, propositos: ["gaming", "programacion", "diseno", "oficina"] },
    { id: "cool-004", tipo: "refrigeracion", nombre: "be quiet! Dark Rock Pro 4", marca: "be quiet!", precio: 89, stock: 15,
      especificaciones: { tipo: "Aire Premium", altura: "162.8mm", ventiladores: "2x 135mm SilentWings", velocidadMax: "1500RPM", ruido: "24.3dBA max" },
      compatibilidad: {}, propositos: ["oficina", "programacion", "diseno"] },
    { id: "cool-005", tipo: "refrigeracion", nombre: "Cooler Master Hyper 212 Black RGB", marca: "Cooler Master", precio: 39, stock: 30,
      especificaciones: { tipo: "Aire Estandar", altura: "158.8mm", ventiladores: "1x 120mm RGB", velocidadMax: "1800RPM", ruido: "27dBA max" },
      compatibilidad: {}, propositos: ["gaming", "oficina"] },
    { id: "cool-006", tipo: "refrigeracion", nombre: "Stock Cooler AMD (Incluido con CPU)", marca: "AMD", precio: 0, stock: 999,
      especificaciones: { tipo: "Aire Basico", ventiladores: "1x 95mm", notas: "Incluido con procesadores AMD Ryzen", velocidadMax: "2800RPM" },
      compatibilidad: {}, propositos: ["oficina"] },
  ];
}

seedIfNeeded().catch(console.error);
Deno.serve(app.fetch);
