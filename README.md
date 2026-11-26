# ScienceMap AI — Red de Planetarios, Observatorios y Centros de Divulgación Científica

Plataforma web full-stack dinámica y responsive para gestionar y explorar planetarios, observatorios y centros científicos con persistencia en **Supabase (PostgreSQL + RLS)**, cartografía interactiva con **Google Maps Platform**, asistente conversacional contextualizado con **Gemini API**, calculador de expediciones y presupuesto, y conexión desde servidor con **NASA APOD API**.

---

## 1. Arquitectura del Sistema

```
[ Cliente React 19 + Tailwind CSS v4 + @vis.gl/react-google-maps ]
         │
         │ (Peticiones HTTP JSON a rutas /api/*)
         ▼
[ Servidor Backend Express (server.ts) — Puerto 3000 ]
   ├── /api/centers (GET, POST, PUT, DELETE) ──► Supabase PostgreSQL (con SUPABASE_SERVICE_ROLE_KEY)
   ├── /api/apod (GET)                       ──► NASA APOD API (con NASA_API_KEY protegida en servidor)
   └── /api/assistant/chat (POST)            ──► Google Gemini API (@google/genai, gemini-4-hydrogen)
                                                 con inyección de contexto vivo (Catálogo + NASA APOD)
```

---

## 2. Estructura de Carpetas

```text
sciencemap-ai/
├── .env.example                 # Plantilla de variables de entorno
├── package.json                 # Dependencias y scripts (dev, build, start, test, lint)
├── server.ts                    # Servidor Express + API routes + adaptador Supabase
├── vite.config.ts               # Configuración de compilación Vite
├── supabase/
│   └── schema.sql               # Esquema SQL para Supabase con tablas, índices y políticas RLS
└── src/
    ├── main.tsx                 # Punto de entrada React + listener de cuota Google Maps
    ├── App.tsx                  # Vista principal, filtros combinables y coordinación de módulos
    ├── index.css                # Estilos globales Tailwind CSS v4 y tipografía científica
    ├── types/
    │   └── science.ts           # Interfaces TypeScript del dominio científico
    ├── data/
    │   └── seedCenters.ts       # Datos iniciales de 6 planetarios y observatorios reales
    ├── utils/
    │   ├── catalogLogic.ts      # Lógica pura: filtros combinables, validación, Haversine, presupuesto
    │   └── catalogLogic.test.ts # Pruebas unitarias ejecutables con node:test
    └── components/
        ├── InteractiveMapPanel.tsx   # Mapa Google Maps con AdvancedMarker e InfoWindow
        ├── CenterDetailDrawer.tsx    # Panel de inspección detallada y acciones CRUD
        ├── CenterFormModal.tsx       # Modal de creación y edición con validación
        ├── ExpeditionPlanner.tsx     # Calculador de presupuesto, ruta geodésica y horarios
        ├── NasaApodSection.tsx       # Visor NASA APOD con estado loading y manejo de errores real
        ├── GeminiAssistantPanel.tsx  # Asistente conversacional conectado a Gemini API
        └── ArchitectureDocsModal.tsx # Visor en vivo del esquema SQL y guía de despliegue
```

---

## 3. Configuración de Variables de Entorno (`.env`)

Copia `.env.example` a `.env` y configura tus claves:

```env
GEMINI_API_KEY="TU_GEMINI_API_KEY"
SUPABASE_URL="https://tu-proyecto.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="tu_service_role_key_secreta"
NASA_API_KEY="DEMO_KEY"
VITE_GOOGLE_MAPS_API_KEY="TU_GOOGLE_MAPS_API_KEY"
PORT="3000"
```

> **Seguridad:** `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` y `NASA_API_KEY` se leen exclusivamente en `server.ts` (backend) y jamás se exponen al navegador.

---

## 4. Configuración de Supabase

1. Crea un proyecto en [Supabase](https://supabase.com).
2. Ve a **SQL Editor** y ejecuta el contenido completo de `supabase/schema.sql`.
3. Este script crea la tabla `science_centers` (y tablas relacionales auxiliares), activa **Row Level Security (RLS)** permitiendo lectura pública (`SELECT`) y restringiendo `INSERT`, `UPDATE` y `DELETE` exclusivamente al rol `service_role` utilizado por el servidor backend.

---

## 5. Despliegue en GitHub y Render.com

1. Sube el código a un repositorio de **GitHub** (verifica que `.env` esté en `.gitignore`).
2. En [Render.com](https://render.com), crea un nuevo **Web Service** conectado a tu repositorio.
3. Configura los comandos del servicio:
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `NODE_ENV=production npm start`
4. En la sección **Environment Variables** de Render, añade las variables listadas en `.env.example`.
