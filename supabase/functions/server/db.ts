import { createClient } from "jsr:@supabase/supabase-js@2.49.0";

const getSupabaseConfig = () => {
  const url = Deno.env.get("BASE_URL") ?? Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("BASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) {
    console.error("[DB CLIENT ERROR] Environment variables missing:", {
      BASE_URL: Boolean(Deno.env.get("BASE_URL")),
      SUPABASE_URL: Boolean(Deno.env.get("SUPABASE_URL")),
      BASE_SERVICE_ROLE_KEY: Boolean(Deno.env.get("BASE_SERVICE_ROLE_KEY")),
      SUPABASE_SERVICE_ROLE_KEY: Boolean(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")),
    });
    throw new Error("Supabase env vars missing. Configure BASE_URL or SUPABASE_URL and BASE_SERVICE_ROLE_KEY or SUPABASE_SERVICE_ROLE_KEY.");
  }
  return { url, serviceKey };
};

const supabase = () => {
  const { url, serviceKey } = getSupabaseConfig();
  return createClient(url, serviceKey);
};

const normalizeConfigRow = (row: any) => ({
  id: row.id,
  userId: row.user_id,
  ...row.data,
  tipo: row.tipo ?? row.data?.tipo,
  precioTotal: row.precio_total ?? row.data?.precioTotal,
  compatible: row.data?.compatible ?? row.compatible,
  fechaCreacion: row.fecha_creacion,
});

export const getUserById = async (id: string) => {
  const { data, error } = await supabase().from("users").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
};

export const getUserByEmail = async (email: string) => {
  const { data, error } = await supabase().from("users").select("*").eq("email", email).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
};

export const getAllUsers = async () => {
  const { data, error } = await supabase().from("users").select("*");
  if (error) throw new Error(error.message);
  return data ?? [];
};

export const upsertUser = async (user: any) => {
  const { error } = await supabase().from("users").upsert(user, { onConflict: "id" });
  if (error) throw new Error(error.message);
};

export const getComponents = async (tipo?: string, proposito?: string) => {
  let query = supabase().from("components").select("*");
  if (tipo) query = query.eq("tipo", tipo);
  if (proposito) query = query.contains("propositos", [proposito]);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
};

export const getComponentById = async (id: string) => {
  const { data, error } = await supabase().from("components").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
};

export const upsertComponent = async (component: any) => {
  const { error } = await supabase().from("components").upsert(component, { onConflict: "id" });
  if (error) throw new Error(error.message);
};

export const deleteComponent = async (id: string) => {
  const { error } = await supabase().from("components").delete().eq("id", id);
  if (error) throw new Error(error.message);
};

export const getConfigurationsByUserId = async (userId: string) => {
  const { data, error } = await supabase().from("configurations").select("*").eq("user_id", userId);
  if (error) throw new Error(error.message);
  return (data ?? []).map(normalizeConfigRow);
};

export const getConfigurationById = async (id: string) => {
  const { data, error } = await supabase().from("configurations").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? normalizeConfigRow(data) : null;
};

export const upsertConfiguration = async (config: any) => {
  const { error } = await supabase().from("configurations").upsert(config, { onConflict: "id" });
  if (error) throw new Error(error.message);
};

export const deleteConfiguration = async (id: string) => {
  const { error } = await supabase().from("configurations").delete().eq("id", id);
  if (error) throw new Error(error.message);
};

export const getAllConfigurations = async () => {
  const { data, error } = await supabase().from("configurations").select("*");
  if (error) throw new Error(error.message);
  return (data ?? []).map(normalizeConfigRow);
};

export const seedComponentsIfEmpty = async (defaultComponents: any[]) => {
  const { data, error } = await supabase().from("components").select("id").limit(1);
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) {
    const { error: seedError } = await supabase().from("components").upsert(defaultComponents);
    if (seedError) throw new Error(seedError.message);
  }
};

export const resetComponents = async (defaultComponents: any[]) => {
  const { error: deleteError } = await supabase().from("components").delete();
  if (deleteError) throw new Error(deleteError.message);
  const { error: seedError } = await supabase().from("components").upsert(defaultComponents);
  if (seedError) throw new Error(seedError.message);
};
