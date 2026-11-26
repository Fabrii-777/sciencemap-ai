-- ============================================================================
-- ScienceMap AI — Esquema SQL Oficial para Supabase (PostgreSQL 15+)
-- Incluye tablas relacionales, índices geoespaciales, triggers y políticas
-- Row Level Security (RLS) con lectura pública y escritura protegida
-- exclusivamente mediante SUPABASE_SERVICE_ROLE_KEY desde el backend Express.
-- ============================================================================

-- 1. Extensión para generación de UUIDs
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Tabla Principal: Centros Científicos (Planetarios, Observatorios y Centros)
CREATE TABLE IF NOT EXISTS public.science_centers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 3),
  institution_type TEXT NOT NULL CHECK (
    institution_type IN ('Planetario', 'Observatorio', 'Centro de Divulgación', 'Radiotelescopio')
  ),
  city TEXT NOT NULL,
  country TEXT NOT NULL,
  address TEXT NOT NULL,
  contact TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  activity_type TEXT NOT NULL CHECK (
    activity_type IN (
      'Observación Astronómica',
      'Proyección Fulldome',
      'Radioastronomía',
      'Divulgación & Talleres',
      'Astrofísica & Museo'
    )
  ),
  cost NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (cost >= 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  description TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '/src/assets/images/observatory_dome_night_1795698799782.jpg',
  altitude_meters INTEGER DEFAULT 0,
  bortle_class INTEGER DEFAULT 4 CHECK (bortle_class BETWEEN 1 AND 9),
  activities JSONB NOT NULL DEFAULT '[]'::jsonb,
  schedules JSONB NOT NULL DEFAULT '[]'::jsonb,
  tickets JSONB NOT NULL DEFAULT '[]'::jsonb,
  services JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabla Relacional Opcional Normalizada: Actividades por Centro
CREATE TABLE IF NOT EXISTS public.center_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id UUID NOT NULL REFERENCES public.science_centers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60 CHECK (duration_minutes > 0),
  min_age INTEGER NOT NULL DEFAULT 0,
  requires_reservation BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabla Relacional Normalizada: Horarios y Sesiones por Centro
CREATE TABLE IF NOT EXISTS public.center_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id UUID NOT NULL REFERENCES public.science_centers(id) ON DELETE CASCADE,
  days TEXT NOT NULL,
  hours TEXT NOT NULL,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Tabla Relacional Normalizada: Tarifas y Entradas por Centro
CREATE TABLE IF NOT EXISTS public.center_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id UUID NOT NULL REFERENCES public.science_centers(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('general', 'student', 'child', 'senior')),
  price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Índices para optimizar filtros combinables por tipo de actividad, costo y coordenadas
CREATE INDEX IF NOT EXISTS idx_science_centers_activity_type ON public.science_centers(activity_type);
CREATE INDEX IF NOT EXISTS idx_science_centers_cost ON public.science_centers(cost);
CREATE INDEX IF NOT EXISTS idx_science_centers_coords ON public.science_centers(latitude, longitude);

-- 7. Trigger automático para updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_science_centers_updated_at ON public.science_centers;
CREATE TRIGGER trg_science_centers_updated_at
BEFORE UPDATE ON public.science_centers
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 8. Row Level Security (RLS) y Control de Permisos de Escritura
-- ============================================================================

ALTER TABLE public.science_centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.center_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.center_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.center_tickets ENABLE ROW LEVEL SECURITY;

-- Políticas de LECTURA PÚBLICA (anon y authenticated pueden consultar el catálogo)
CREATE POLICY "Lectura pública de centros científicos"
  ON public.science_centers
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Lectura pública de actividades"
  ON public.center_activities
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Lectura pública de horarios"
  ON public.center_schedules
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Lectura pública de entradas"
  ON public.center_tickets
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Políticas de ESCRITURA RESTRINGIDA (Solo el servidor backend con service_role
-- o administradores autenticados con rol 'service_role' pueden hacer INSERT/UPDATE/DELETE)
CREATE POLICY "Escritura exclusiva backend service_role en science_centers"
  ON public.science_centers
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Escritura exclusiva backend service_role en center_activities"
  ON public.center_activities
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Escritura exclusiva backend service_role en center_schedules"
  ON public.center_schedules
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Escritura exclusiva backend service_role en center_tickets"
  ON public.center_tickets
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
