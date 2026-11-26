import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Database,
  FolderTree,
  Server,
  ShieldCheck,
  X,
} from 'lucide-react';

interface ArchitectureDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SUPABASE_SQL_SCHEMA = `-- ScienceMap AI — Esquema SQL Oficial para Supabase (PostgreSQL + RLS)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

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
  image_url TEXT NOT NULL,
  altitude_meters INTEGER DEFAULT 0,
  bortle_class INTEGER DEFAULT 4 CHECK (bortle_class BETWEEN 1 AND 9),
  activities JSONB NOT NULL DEFAULT '[]'::jsonb,
  schedules JSONB NOT NULL DEFAULT '[]'::jsonb,
  tickets JSONB NOT NULL DEFAULT '[]'::jsonb,
  services JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tablas Relacionales Normalizadas Adicionales
CREATE TABLE IF NOT EXISTS public.center_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id UUID NOT NULL REFERENCES public.science_centers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  min_age INTEGER NOT NULL DEFAULT 0,
  requires_reservation BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS public.center_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id UUID NOT NULL REFERENCES public.science_centers(id) ON DELETE CASCADE,
  days TEXT NOT NULL,
  hours TEXT NOT NULL,
  notes TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.center_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id UUID NOT NULL REFERENCES public.science_centers(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('general', 'student', 'child', 'senior')),
  price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  description TEXT DEFAULT ''
);

-- Políticas Row Level Security (RLS)
ALTER TABLE public.science_centers ENABLE ROW LEVEL SECURITY;

-- 1. Lectura pública para catálogo y mapa
CREATE POLICY "Lectura pública de centros científicos"
  ON public.science_centers FOR SELECT
  TO anon, authenticated USING (true);

-- 2. Escritura protegida: SOLO el backend con SUPABASE_SERVICE_ROLE_KEY
CREATE POLICY "Escritura exclusiva backend service_role"
  ON public.science_centers FOR ALL
  TO service_role USING (true) WITH CHECK (true);`;

const FOLDER_STRUCTURE = `sciencemap-ai/
├── .env.example                 # Plantilla documentada de variables de entorno
├── package.json                 # Scripts dev, build, start (Render) y test
├── server.ts                    # Backend Express: CRUD Supabase, Proxy NASA APOD y Gemini AI
├── vite.config.ts               # Configuración Vite + Tailwind CSS v4
├── supabase/
│   └── schema.sql               # Esquema PostgreSQL, índices y políticas RLS
└── src/
    ├── main.tsx                 # Punto de entrada React + defensa de cuota Google Maps
    ├── App.tsx                  # Orquestador principal, filtros combinables y vistas
    ├── index.css                # Sistema de diseño espacial (Tailwind v4)
    ├── types/
    │   └── science.ts           # Contratos TypeScript de centros, APOD, chat y planificador
    ├── data/
    │   └── seedCenters.ts       # 6 centros científicos reales precargados
    ├── utils/
    │   ├── catalogLogic.ts      # Lógica pura: filtros, validación, Haversine y presupuesto
    │   └── catalogLogic.test.ts # Suite de pruebas unitarias (node:test)
    └── components/
        ├── InteractiveMapPanel.tsx   # Google Maps (@vis.gl/react-google-maps) + InfoWindow
        ├── CenterDetailDrawer.tsx    # Ficha técnica e inspección con acciones CRUD
        ├── CenterFormModal.tsx       # Modal accesible para Crear/Editar centros
        ├── ExpeditionPlanner.tsx     # Módulo dinámico de presupuesto, ruta y horarios
        ├── NasaApodSection.tsx       # Visor NASA APOD con estados loading y error real
        ├── GeminiAssistantPanel.tsx  # Chat conversacional Gemini con contexto vivo
        └── ArchitectureDocsModal.tsx # Documentación SQL, Arquitectura y Render`;

export const ArchitectureDocsModal: React.FC<ArchitectureDocsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copiedSql, setCopiedSql] = useState(false);

  if (!isOpen) return null;

  const handleCopySql = () => {
    navigator.clipboard?.writeText(SUPABASE_SQL_SCHEMA);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="arch-modal-title"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-[#0B0F17] border border-slate-800 rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Cabecera */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs font-mono text-cyan-400">
              ARQUITECTURA FULL-STACK · SUPABASE SQL · GITHUB & RENDER
            </div>
            <h2 id="arch-modal-title" className="text-base font-bold text-white mt-0.5">
              Documentación Técnica y Esquema SQL de ScienceMap AI
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar documentación técnica"
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300">
          {/* 1. Arquitectura Recomendada */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
              <div className="font-mono text-cyan-400 flex items-center gap-1.5 font-semibold">
                <Code2 className="w-4 h-4" />
                <span>1. Frontend React 19 + Maps</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                SPA modular con Tailwind CSS v4 y <code className="text-slate-200">@vis.gl/react-google-maps</code>. Nunca almacena ni expone claves secretas de Supabase, Gemini ni NASA.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
              <div className="font-mono text-amber-400 flex items-center gap-1.5 font-semibold">
                <Server className="w-4 h-4" />
                <span>2. Backend Express API Proxy</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                Expone <code className="text-slate-200">/api/centers</code> (CRUD), <code className="text-slate-200">/api/apod</code> (Proxy NASA) y <code className="text-slate-200">/api/assistant/chat</code> (Gemini con inyección de catálogo + APOD en vivo).
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
              <div className="font-mono text-emerald-400 flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>3. Supabase + RLS Security</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                Políticas RLS con lectura pública y permisos de escritura restringidos a <code className="text-slate-200">service_role</code> ejecutados exclusivamente desde el servidor Node/Express.
              </p>
            </div>
          </div>

          {/* 2. Esquema SQL de Supabase */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-slate-200 font-semibold flex items-center gap-1.5">
                <Database className="w-4 h-4 text-cyan-400" />
                <span>Esquema SQL para Supabase (supabase/schema.sql)</span>
              </h3>
              <button
                type="button"
                onClick={handleCopySql}
                className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center gap-1.5 font-mono text-[11px]"
              >
                {copiedSql ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>SQL Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar Script SQL</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-cyan-200 overflow-x-auto max-h-64">
              {SUPABASE_SQL_SCHEMA}
            </pre>
          </div>

          {/* 3. Estructura de Carpetas */}
          <div className="space-y-2">
            <h3 className="font-mono text-slate-200 font-semibold flex items-center gap-1.5">
              <FolderTree className="w-4 h-4 text-cyan-400" />
              <span>Estructura Modular del Proyecto</span>
            </h3>
            <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300 overflow-x-auto">
              {FOLDER_STRUCTURE}
            </pre>
          </div>

          {/* 4. Pasos de Despliegue en GitHub y Render */}
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
            <h3 className="font-mono text-slate-100 font-semibold">
              Guía Paso a Paso para Despliegue en GitHub y Render.com
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 text-slate-300 leading-relaxed">
              <li>
                <strong>Supabase:</strong> Crea un nuevo proyecto en Supabase, abre el <em>SQL Editor</em> y ejecuta el contenido de <code className="text-cyan-300">supabase/schema.sql</code>. Copia <code className="text-cyan-300">SUPABASE_URL</code> y <code className="text-cyan-300">SUPABASE_SERVICE_ROLE_KEY</code> desde <em>Project Settings &gt; API</em>.
              </li>
              <li>
                <strong>GitHub:</strong> Sube el repositorio asegurándote de que <code className="text-cyan-300">.env</code> esté excluido en <code className="text-cyan-300">.gitignore</code> y que <code className="text-cyan-300">.env.example</code> esté incluido.
              </li>
              <li>
                <strong>Render (Web Service):</strong> Conecta tu repositorio de GitHub en Render.com como un <strong>Web Service (Node)</strong>:
                <ul className="list-disc list-inside ml-5 mt-1 font-mono text-[11px] text-slate-400">
                  <li>Build Command: <span className="text-slate-200">npm install &amp;&amp; npm run build</span></li>
                  <li>Start Command: <span className="text-slate-200">NODE_ENV=production npm start</span></li>
                </ul>
              </li>
              <li>
                <strong>Variables de Entorno en Render:</strong> En la pestaña <em>Environment</em> de Render, configura <code className="text-cyan-300">GEMINI_API_KEY</code>, <code className="text-cyan-300">SUPABASE_URL</code>, <code className="text-cyan-300">SUPABASE_SERVICE_ROLE_KEY</code>, <code className="text-cyan-300">NASA_API_KEY</code> y <code className="text-cyan-300">VITE_GOOGLE_MAPS_API_KEY</code>.
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
