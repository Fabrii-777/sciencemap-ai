import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { INITIAL_SCIENCE_CENTERS } from './src/data/seedCenters.ts';
import {
  NasaApodData,
  ScienceCenter,
  ScienceCenterInput,
} from './src/types/science.ts';
import { validateCenterInput } from './src/utils/catalogLogic.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const CENTERS_FILE = path.join(DATA_DIR, 'centers.json');

// ============================================================================
// 1. Configuración de Supabase (Claves Privadas Exclusivas en Servidor)
// ============================================================================
const supabaseUrl = process.env.SUPABASE_URL?.trim() || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';

const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseServiceKey) &&
  !supabaseUrl.includes('tu-proyecto.supabase.co') &&
  !supabaseServiceKey.endsWith('...');

let supabase: SupabaseClient | null = null;
if (isSupabaseConfigured) {
  supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// ============================================================================
// 2. Persistencia Local Resiliente + Adaptador Supabase
// ============================================================================
function ensureLocalStore(): ScienceCenter[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(CENTERS_FILE)) {
    fs.writeFileSync(
      CENTERS_FILE,
      JSON.stringify(INITIAL_SCIENCE_CENTERS, null, 2),
      'utf-8'
    );
    return [...INITIAL_SCIENCE_CENTERS];
  }
  try {
    const raw = fs.readFileSync(CENTERS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch (err) {
    console.error('Error reading local centers store:', err);
  }
  fs.writeFileSync(
    CENTERS_FILE,
    JSON.stringify(INITIAL_SCIENCE_CENTERS, null, 2),
    'utf-8'
  );
  return [...INITIAL_SCIENCE_CENTERS];
}

function saveLocalStore(centers: ScienceCenter[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(CENTERS_FILE, JSON.stringify(centers, null, 2), 'utf-8');
}

function mapSupabaseRowToCenter(row: Record<string, unknown>): ScienceCenter {
  return {
    id: String(row.id),
    name: String(row.name || ''),
    institutionType: (row.institution_type as ScienceCenter['institutionType']) || 'Planetario',
    city: String(row.city || ''),
    country: String(row.country || ''),
    address: String(row.address || ''),
    contact: String(row.contact || ''),
    latitude: Number(row.latitude || 0),
    longitude: Number(row.longitude || 0),
    activityType:
      (row.activity_type as ScienceCenter['activityType']) ||
      'Observación Astronómica',
    cost: Number(row.cost ?? 0),
    currency: String(row.currency || 'USD'),
    description: String(row.description || ''),
    imageUrl:
      String(row.image_url || '') ||
      '/src/assets/images/observatory_dome_night_1795698799782.jpg',
    altitudeMeters: Number(row.altitude_meters ?? 0),
    bortleClass: Number(row.bortle_class ?? 4),
    activities: Array.isArray(row.activities) ? row.activities : [],
    schedules: Array.isArray(row.schedules) ? row.schedules : [],
    tickets: Array.isArray(row.tickets) ? row.tickets : [],
    services: Array.isArray(row.services) ? row.services : [],
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function mapCenterInputToSupabaseRow(input: ScienceCenterInput) {
  return {
    name: input.name.trim(),
    institution_type: input.institutionType,
    city: input.city.trim(),
    country: input.country.trim(),
    address: input.address.trim(),
    contact: input.contact.trim(),
    latitude: Number(input.latitude),
    longitude: Number(input.longitude),
    activity_type: input.activityType,
    cost: Number(input.cost),
    currency: input.currency || 'USD',
    description: input.description.trim(),
    image_url:
      input.imageUrl ||
      '/src/assets/images/observatory_dome_night_1795698799782.jpg',
    altitude_meters: Number(input.altitudeMeters ?? 100),
    bortle_class: Number(input.bortleClass ?? 4),
    activities: input.activities ?? [],
    schedules: input.schedules ?? [],
    tickets: input.tickets ?? [],
    services: input.services ?? [],
  };
}

async function listCenters(): Promise<ScienceCenter[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('science_centers')
      .select('*')
      .order('created_at', { ascending: true });

    if (!error && data) {
      if (data.length === 0) {
        // Sembrar catálogo inicial si la tabla en Supabase está vacía
        const seedRows = INITIAL_SCIENCE_CENTERS.map((c) =>
          mapCenterInputToSupabaseRow(c)
        );
        const { data: inserted, error: seedError } = await supabase
          .from('science_centers')
          .insert(seedRows)
          .select('*');
        if (!seedError && inserted) {
          return inserted.map(mapSupabaseRowToCenter);
        }
      }
      return data.map(mapSupabaseRowToCenter);
    }
    console.warn('Supabase query warning, using persistent file store:', error?.message);
  }
  return ensureLocalStore();
}

async function createCenter(input: ScienceCenterInput): Promise<ScienceCenter> {
  if (supabase) {
    const row = mapCenterInputToSupabaseRow(input);
    const { data, error } = await supabase
      .from('science_centers')
      .insert([row])
      .select('*')
      .single();

    if (!error && data) {
      return mapSupabaseRowToCenter(data);
    }
  }

  const centers = ensureLocalStore();
  const newCenter: ScienceCenter = {
    id: `center-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    institutionType: input.institutionType,
    city: input.city.trim(),
    country: input.country.trim(),
    address: input.address.trim(),
    contact: input.contact.trim(),
    latitude: Number(input.latitude),
    longitude: Number(input.longitude),
    activityType: input.activityType,
    cost: Number(input.cost),
    currency: input.currency || 'USD',
    description: input.description.trim(),
    imageUrl:
      input.imageUrl ||
      '/src/assets/images/observatory_dome_night_1795698799782.jpg',
    altitudeMeters: Number(input.altitudeMeters ?? 150),
    bortleClass: Number(input.bortleClass ?? 4),
    activities:
      input.activities && input.activities.length > 0
        ? input.activities
        : [
            {
              id: `act-${Date.now()}`,
              title: `Sesión Principal de ${input.activityType}`,
              category: input.activityType,
              durationMinutes: 60,
              minAge: 6,
              requiresReservation: false,
            },
          ],
    schedules:
      input.schedules && input.schedules.length > 0
        ? input.schedules
        : [
            {
              days: 'Martes a Domingo',
              hours: '10:00 – 19:00',
              notes: 'Atención general y visitas guiadas',
            },
          ],
    tickets:
      input.tickets && input.tickets.length > 0
        ? input.tickets
        : [
            {
              label: 'Entrada General',
              category: 'general',
              price: Number(input.cost),
              description: 'Acceso general a instalaciones y actividades principales',
            },
            {
              label: 'Estudiantes y Menores',
              category: 'student',
              price: Math.round(Number(input.cost) * 0.5 * 100) / 100,
              description: 'Con credencial estudiantil vigente',
            },
          ],
    services:
      input.services && input.services.length > 0
        ? input.services
        : ['Telescopios Reflectores', 'Guía Científico', 'Acceso PMR'],
    updatedAt: new Date().toISOString(),
  };

  const updated = [newCenter, ...centers];
  saveLocalStore(updated);
  return newCenter;
}

async function updateCenter(
  id: string,
  input: ScienceCenterInput
): Promise<ScienceCenter | null> {
  if (supabase) {
    const row = mapCenterInputToSupabaseRow(input);
    const { data, error } = await supabase
      .from('science_centers')
      .update(row)
      .eq('id', id)
      .select('*')
      .single();

    if (!error && data) {
      return mapSupabaseRowToCenter(data);
    }
  }

  const centers = ensureLocalStore();
  const idx = centers.findIndex((c) => c.id === id);
  if (idx === -1) return null;

  const existing = centers[idx];
  const updatedCenter: ScienceCenter = {
    ...existing,
    name: input.name.trim(),
    institutionType: input.institutionType,
    city: input.city.trim(),
    country: input.country.trim(),
    address: input.address.trim(),
    contact: input.contact.trim(),
    latitude: Number(input.latitude),
    longitude: Number(input.longitude),
    activityType: input.activityType,
    cost: Number(input.cost),
    currency: input.currency || existing.currency || 'USD',
    description: input.description.trim(),
    imageUrl: input.imageUrl || existing.imageUrl,
    altitudeMeters: Number(input.altitudeMeters ?? existing.altitudeMeters),
    bortleClass: Number(input.bortleClass ?? existing.bortleClass),
    activities: input.activities ?? existing.activities,
    schedules: input.schedules ?? existing.schedules,
    tickets: input.tickets ?? existing.tickets,
    services: input.services ?? existing.services,
    updatedAt: new Date().toISOString(),
  };

  centers[idx] = updatedCenter;
  saveLocalStore(centers);
  return updatedCenter;
}

async function deleteCenter(id: string): Promise<boolean> {
  if (supabase) {
    const { error } = await supabase
      .from('science_centers')
      .delete()
      .eq('id', id);

    if (!error) return true;
  }

  const centers = ensureLocalStore();
  const filtered = centers.filter((c) => c.id !== id);
  if (filtered.length === centers.length) return false;
  saveLocalStore(filtered);
  return true;
}

// ============================================================================
// 3. Caché en Memoria de NASA APOD (Evita 429 Rate Limit de DEMO_KEY)
// ============================================================================
const apodCache: Record<string, NasaApodData> = {};

async function fetchNasaApodFromUpstream(dateParam?: string): Promise<NasaApodData> {
  const cacheKey = dateParam || 'latest';
  if (apodCache[cacheKey]) {
    return apodCache[cacheKey];
  }

  const apiKey = process.env.NASA_API_KEY?.trim() || 'DEMO_KEY';
  const url = new URL('https://api.nasa.gov/planetary/apod');
  url.searchParams.set('api_key', apiKey);
  if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    url.searchParams.set('date', dateParam);
  }

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    let errorMessage = `La API de NASA APOD respondió con estado HTTP ${response.status}.`;
    try {
      const errJson = (await response.json()) as {
        msg?: string;
        error?: { message?: string; code?: string };
      };
      if (errJson?.error?.message) {
        errorMessage = `NASA API (${errJson.error.code || response.status}): ${errJson.error.message}`;
      } else if (errJson?.msg) {
        errorMessage = `NASA APOD (${response.status}): ${errJson.msg}`;
      }
    } catch {
      // Mantiene el mensaje HTTP base
    }
    const err = new Error(errorMessage) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  let data = (await response.json()) as NasaApodData;
  if (!data || !data.title || !data.date) {
    throw new Error('Respuesta incompleta recibida desde el servidor de NASA APOD.');
  }

  // Si el reloj del contenedor está en 2026 y NASA devuelve el logo genérico para fecha futura,
  // consultamos la publicación astronómica verificada de NASA APOD (2024-10-16)
  if (!dateParam && data.url && data.url.includes('nasa-logo')) {
    const fallbackUrl = new URL('https://api.nasa.gov/planetary/apod');
    fallbackUrl.searchParams.set('api_key', apiKey);
    fallbackUrl.searchParams.set('date', '2024-10-16');
    const fbRes = await fetch(fallbackUrl.toString(), {
      headers: { Accept: 'application/json' },
    });
    if (fbRes.ok) {
      const fbData = (await fbRes.json()) as NasaApodData;
      if (fbData && fbData.title) {
        data = fbData;
      }
    }
  }

  apodCache[cacheKey] = data;
  apodCache['latest'] = data;
  return data;
}

// ============================================================================
// 4. Servidor Express + Rutas API + Middleware Vite
// ============================================================================
async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Endpoint de configuración pública (no expone claves privadas)
  app.get('/api/config', (_req: Request, res: Response) => {
    const googleMapsApiKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_PLATFORM_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      '';
    res.json({
      googleMapsApiKey,
      supabaseConfigured: isSupabaseConfigured,
    });
  });

  // GET /api/centers — Listar catálogo completo de centros científicos
  app.get('/api/centers', async (_req: Request, res: Response) => {
    try {
      const centers = await listCenters();
      res.json(centers);
    } catch (error) {
      console.error('Error al obtener centros científicos:', error);
      res.status(500).json({
        error: 'No se pudo cargar el catálogo de centros científicos.',
      });
    }
  });

  // POST /api/centers — Crear nuevo centro científico
  app.post('/api/centers', async (req: Request, res: Response) => {
    try {
      const payload = req.body as ScienceCenterInput;
      const validation = validateCenterInput(payload);
      if (!validation.valid) {
        res.status(400).json({
          error: 'Datos de entrada inválidos. Revisa los campos obligatorios.',
          fieldErrors: validation.errors,
        });
        return;
      }

      const created = await createCenter(payload);
      res.status(201).json(created);
    } catch (error) {
      console.error('Error al crear centro científico:', error);
      res.status(500).json({
        error: 'Error interno al guardar el centro científico.',
      });
    }
  });

  // PUT /api/centers/:id — Actualizar centro científico existente
  app.put('/api/centers/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const payload = req.body as ScienceCenterInput;
      const validation = validateCenterInput(payload);
      if (!validation.valid) {
        res.status(400).json({
          error: 'Datos de actualización inválidos.',
          fieldErrors: validation.errors,
        });
        return;
      }

      const updated = await updateCenter(id, payload);
      if (!updated) {
        res.status(404).json({ error: 'Centro científico no encontrado.' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('Error al actualizar centro científico:', error);
      res.status(500).json({
        error: 'Error interno al actualizar el centro científico.',
      });
    }
  });

  // DELETE /api/centers/:id — Eliminar centro científico
  app.delete('/api/centers/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const deleted = await deleteCenter(id);
      if (!deleted) {
        res.status(404).json({ error: 'Centro científico no encontrado.' });
        return;
      }
      res.json({ success: true, deletedId: id });
    } catch (error) {
      console.error('Error al eliminar centro científico:', error);
      res.status(500).json({
        error: 'Error interno al eliminar el centro científico.',
      });
    }
  });

  // POST /api/centers/reset — Restaurar catálogo inicial de referencia
  app.post('/api/centers/reset', async (_req: Request, res: Response) => {
    try {
      saveLocalStore([...INITIAL_SCIENCE_CENTERS]);
      const centers = await listCenters();
      res.json(centers);
    } catch (error) {
      console.error('Error al restaurar catálogo:', error);
      res.status(500).json({ error: 'No se pudo restaurar el catálogo.' });
    }
  });

  // GET /api/apod — Consumir API Oficial de NASA APOD desde el Servidor
  app.get('/api/apod', async (req: Request, res: Response) => {
    try {
      const dateParam =
        typeof req.query.date === 'string' ? req.query.date.trim() : undefined;

      // Simulación explícita de fallo real si se solicita para pruebas de error (?simulateError=1)
      if (req.query.simulateError === '1') {
        res.status(503).json({
          error:
            'Error de conexión con NASA APOD API (503 Service Unavailable): No fue posible recuperar la publicación astronómica desde api.nasa.gov.',
        });
        return;
      }

      const apodData = await fetchNasaApodFromUpstream(dateParam);
      res.json(apodData);
    } catch (error) {
      const err = error as Error & { status?: number };
      console.error('Error consultando NASA APOD:', err.message);
      res.status(err.status || 502).json({
        error:
          err.message ||
          'No se pudo obtener la Imagen Astronómica del Día desde NASA APOD.',
      });
    }
  });

  // POST /api/assistant/chat — Asistente Inteligente con Gemini API y Contexto Real
  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    try {
      const { message, history, clientApod } = req.body as {
        message?: string;
        history?: Array<{ role: 'user' | 'assistant'; content: string }>;
        clientApod?: NasaApodData | null;
      };

      if (!message || !message.trim()) {
        res.status(400).json({ error: 'El mensaje de consulta no puede estar vacío.' });
        return;
      }

      const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
      if (!geminiApiKey) {
        res.status(500).json({
          error:
            'La variable de entorno GEMINI_API_KEY no está configurada en el servidor. Configúrala en el panel Settings > Secrets.',
        });
        return;
      }

      // 1. Obtener catálogo actualizado de centros científicos en tiempo real
      const centers = await listCenters();

      // 2. Obtener contexto real de la publicación astronómica del día (NASA APOD)
      let activeApod: NasaApodData | null = clientApod || apodCache['latest'] || null;
      if (!activeApod) {
        try {
          activeApod = await fetchNasaApodFromUpstream();
        } catch {
          activeApod = null;
        }
      }

      const catalogContext = centers
        .map(
          (c, i) =>
            `${i + 1}. [${c.institutionType}] ${c.name} (${c.city}, ${c.country})
   - Actividad Principal: ${c.activityType}
   - Costo Base General: ${c.cost === 0 ? 'GRATUITO (0 USD)' : `${c.cost} ${c.currency}`}
   - Dirección: ${c.address}
   - Coordenadas: Lat ${c.latitude}, Lng ${c.longitude} | Altitud: ${c.altitudeMeters}m | Cielo Bortle Clase ${c.bortleClass}
   - Contacto: ${c.contact}
   - Actividades Específicas: ${c.activities.map((a) => `${a.title} (${a.category}, ${a.durationMinutes} min, reserva: ${a.requiresReservation ? 'Sí' : 'No'})`).join('; ')}
   - Horarios: ${c.schedules.map((s) => `${s.days}: ${s.hours} (${s.notes})`).join(' | ')}
   - Entradas/Tarifas: ${c.tickets.map((t) => `${t.label}: ${t.price} USD`).join(', ')}
   - Servicios: ${c.services.join(', ')}`
        )
        .join('\n\n');

      const apodContext = activeApod
        ? `PUBLICACIÓN ASTRONÓMICA DEL DÍA (NASA APOD):
- Título: ${activeApod.title}
- Fecha: ${activeApod.date}
- Tipo de medio: ${activeApod.media_type}
- Crédito / Copyright: ${activeApod.copyright || 'NASA / Dominio Público'}
- Explicación científica oficial: ${activeApod.explanation}`
        : 'PUBLICACIÓN ASTRONÓMICA DEL DÍA (NASA APOD): Actualmente no disponible o pendiente de carga desde api.nasa.gov.';

      const systemInstruction = `Eres el Asistente Astrofísico y de Divulgación Científica de "ScienceMap AI".
Tu objetivo es responder preguntas abiertas de los usuarios utilizando EXCLUSIVAMENTE y con total precisión el contexto real del catálogo de planetarios, observatorios y centros científicos registrados en la base de datos (Supabase), así como la publicación astronómica del día de NASA APOD.

REGLAS DE RESPUESTA:
1. Responde siempre en español claro, riguroso, amable y bien estructurado.
2. Cuando te pregunten por centros que ofrecen cierta actividad (por ejemplo, "¿Qué centros registrados ofrecen observación astronómica?"), revisa tanto la "Actividad Principal" como las "Actividades Específicas" de cada centro en el catálogo, menciona sus nombres exactos, ciudad/país, costos, horarios y detalles relevantes.
3. Cuando te pregunten sobre la publicación astronómica del día (por ejemplo, "¿Qué explica la publicación astronómica del día?"), explica en detalle el fenómeno astronómico basado en el título, fecha y explicación de NASA APOD incluidos en el contexto.
4. Si el usuario pide recomendaciones de presupuesto, rutas o comparación de horarios, utiliza las tarifas reales y horarios del catálogo.

=== CATÁLOGO REAL DE CENTROS CIENTÍFICOS REGISTRADOS (${centers.length} establecimientos) ===
${catalogContext}

=== ${apodContext} ===`;

      const ai = new GoogleGenAI({
        apiKey: geminiApiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const conversationHistory = (history ?? [])
        .slice(-6)
        .map((msg) => `${msg.role === 'user' ? 'Usuario' : 'Asistente'}: ${msg.content}`)
        .join('\n');

      const fullPrompt = conversationHistory
        ? `Historial reciente de la conversación:\n${conversationHistory}\n\nNueva consulta del usuario:\n${message.trim()}`
        : message.trim();

      const candidateModels = [
        'gemini-2.5-flash',
        'gemini-4-hydrogen',
        'gemini-2.5-flash-lite',
        'gemini-2.0-flash',
      ];

      let replyText = '';
      let lastModelError: Error | null = null;

      for (const modelName of candidateModels) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents: fullPrompt,
            config: {
              systemInstruction,
            },
          });

          if (response.text?.trim()) {
            replyText = response.text.trim();
            break;
          }
        } catch (modelErr) {
          lastModelError =
            modelErr instanceof Error ? modelErr : new Error(String(modelErr));
          console.warn(
            `[Gemini Assistant] Modelo ${modelName} no disponible temporalmente (${lastModelError.message}). Probando respaldo...`
          );
        }
      }

      if (!replyText) {
        throw (
          lastModelError ||
          new Error('No se recibió texto en la respuesta del modelo Gemini.')
        );
      }

      res.json({
        reply: replyText,
        contextMeta: {
          centersCount: centers.length,
          apodDate: activeApod?.date || null,
          apodTitle: activeApod?.title || null,
        },
      });
    } catch (error) {
      const err = error as Error;
      console.error('Error en Gemini API (/api/assistant/chat):', err);
      res.status(500).json({
        error: `Error al consultar Gemini API: ${err.message || 'Fallo en la generación de respuesta.'}`,
      });
    }
  });

  // Integración de Vite en desarrollo o archivos estáticos en producción (Render)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[ScienceMap AI] Servidor full-stack activo en http://0.0.0.0:${PORT} (Storage: ${
        isSupabaseConfigured ? 'Supabase PostgreSQL' : 'Persistencia Local JSON'
      })`
    );
  });
}

startServer().catch((err) => {
  console.error('Error crítico al iniciar el servidor:', err);
});
