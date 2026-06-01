-- Supabase database schema for SICOP-GAMER

-- Users table for app profiles
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  nombre TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  fecha_registro TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Components table to store hardware parts
CREATE TABLE IF NOT EXISTS components (
  id TEXT PRIMARY KEY,
  tipo TEXT,
  nombre TEXT,
  marca TEXT,
  precio NUMERIC,
  stock INTEGER,
  especificaciones JSONB,
  compatibilidad JSONB,
  propositos TEXT[]
);

CREATE INDEX IF NOT EXISTS idx_components_tipo ON components(tipo);
CREATE INDEX IF NOT EXISTS idx_components_propositos ON components USING GIN (propositos);

-- Configurations table for saved PC builds
CREATE TABLE IF NOT EXISTS configurations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  data JSONB NOT NULL,
  tipo TEXT,
  precio_total NUMERIC,
  fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_configurations_user_id ON configurations(user_id);
CREATE INDEX IF NOT EXISTS idx_configurations_tipo ON configurations(tipo);
