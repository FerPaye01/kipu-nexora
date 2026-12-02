-- ============================================================================
-- ESQUEMA FINAL DE BASE DE DATOS - KIPU LABS / NEXORA AI
-- Hackathon HACK[CIS] UNI 2026 - Track Educación (Manantial)
-- Motor: PostgreSQL 15+ (Supabase) | Privacidad por Diseño (Zero-PII)
-- ============================================================================

-- 1. PERSISTENCIA DE SESIONES ANÓNIMAS (Backend FastAPI - plan-backend.md §6.7)
CREATE TABLE IF NOT EXISTS sesiones (
  id UUID PRIMARY KEY,
  codigo_retorno TEXT UNIQUE,
  datos JSONB NOT NULL,               -- Estado Sesion serializado (Zero-PII, sin texto libre)
  version INT NOT NULL DEFAULT 0,     -- Control de concurrencia optimista
  actualizada_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  vence_en TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sesiones_codigo_retorno ON sesiones (codigo_retorno);
CREATE INDEX IF NOT EXISTS idx_sesiones_vence_en ON sesiones (vence_en);

-- 2. TELEMETRÍA ANÓNIMA PARA MEJORA DEL BANCO DE PREGUNTAS
CREATE TABLE IF NOT EXISTS eventos (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id UUID NOT NULL,
  momento TIMESTAMPTZ NOT NULL,
  version_banco TEXT NOT NULL,
  estado TEXT NOT NULL,
  pregunta_id TEXT NOT NULL,
  tipo TEXT NOT NULL,
  codigos TEXT[] NOT NULL DEFAULT '{}',
  latencia TEXT,
  ruta TEXT,
  num_etiquetas INT
);

CREATE INDEX IF NOT EXISTS idx_eventos_pregunta_id ON eventos (pregunta_id);

-- 3. CATÁLOGO OFICIAL DE CARRERAS (40 registros oficiales Manantial C01 - C40)
CREATE TABLE IF NOT EXISTS carreras (
  id VARCHAR(10) PRIMARY KEY,
  nombre TEXT NOT NULL,
  tipo TEXT NOT NULL,
  area TEXT NOT NULL,
  duracion_anios INT NOT NULL,
  pension_mensual_min_soles_ref INT NOT NULL,
  pension_mensual_max_soles_ref INT NOT NULL,
  etiqueta_costo TEXT NOT NULL,
  indice_exigencia_0_20 NUMERIC(4,1) NOT NULL,
  requisitos TEXT NOT NULL,
  cursos_relacionados TEXT[] NOT NULL,
  intereses_afines TEXT[] NOT NULL,
  salidas_laborales TEXT[] NOT NULL,
  es_oficial_csv BOOLEAN DEFAULT true,
  fuente_datos TEXT DEFAULT 'CSV Oficial Manantial (HACK[CIS] 2026)',
  costo_es_referencial BOOLEAN DEFAULT false
);

-- 4. BANCO DE PRUEBAS OFICIAL (10 Perfiles Ficticios P01 - P10)
CREATE TABLE IF NOT EXISTS perfiles_ficticios (
  id VARCHAR(10) PRIMARY KEY,
  edad INT NOT NULL,
  grado TEXT NOT NULL,
  ciudad TEXT NOT NULL,
  intereses TEXT[] NOT NULL,
  fortalezas TEXT[] NOT NULL,
  nota_matematica VARCHAR(5),
  nota_comunicacion VARCHAR(5),
  nota_ciencia_tecnologia VARCHAR(5),
  nota_ciencias_sociales VARCHAR(5),
  nota_ingles VARCHAR(5),
  nota_arte_cultura VARCHAR(5),
  nota_educacion_trabajo VARCHAR(5),
  presupuesto_mensual_soles INT NOT NULL,
  rango_presupuesto TEXT NOT NULL,
  preferencia TEXT NOT NULL,
  preocupacion TEXT NOT NULL
);

-- ============================================================================
-- SEGURIDAD (ROW LEVEL SECURITY & PERMISOS DE SERVICIO)
-- ============================================================================
ALTER TABLE sesiones ENABLE ROW LEVEL SECURITY;
ALTER TABLE eventos ENABLE ROW LEVEL SECURITY;
ALTER TABLE carreras ENABLE ROW LEVEL SECURITY;
ALTER TABLE perfiles_ficticios ENABLE ROW LEVEL SECURITY;

-- Tablas maestras de solo lectura pública (para autocompletado demo en Frontend)
DROP POLICY IF EXISTS "Publico_carreras" ON carreras;
CREATE POLICY "Publico_carreras" ON carreras FOR SELECT USING (true);

DROP POLICY IF EXISTS "Publico_perfiles" ON perfiles_ficticios;
CREATE POLICY "Publico_perfiles" ON perfiles_ficticios FOR SELECT USING (true);

-- Sin políticas públicas en 'sesiones' y 'eventos':
-- Solo el backend FastAPI accede mediante SUPABASE_SECRET_KEY (rol service_role).
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sesiones TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.eventos TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.eventos_id_seq TO service_role;
