import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Database,
  Edit3,
  Filter,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  ActivityType,
  CostFilterMode,
  InstitutionType,
  NasaApodData,
  ScienceCenter,
  ScienceCenterInput,
} from './types/science.ts';
import { INITIAL_SCIENCE_CENTERS } from './data/seedCenters.ts';
import { filterCenters } from './utils/catalogLogic.ts';
import { InteractiveMapPanel } from './components/InteractiveMapPanel.tsx';
import { CenterDetailDrawer } from './components/CenterDetailDrawer.tsx';
import { CenterFormModal } from './components/CenterFormModal.tsx';
import { ExpeditionPlanner } from './components/ExpeditionPlanner.tsx';
import { NasaApodSection } from './components/NasaApodSection.tsx';
import { GeminiAssistantPanel } from './components/GeminiAssistantPanel.tsx';
import { ArchitectureDocsModal } from './components/ArchitectureDocsModal.tsx';

const ACTIVITY_FILTER_OPTIONS: Array<{ label: string; value: ActivityType | 'ALL' }> = [
  { label: 'Todas las Actividades', value: 'ALL' },
  { label: 'Observación Astronómica', value: 'Observación Astronómica' },
  { label: 'Proyección Fulldome', value: 'Proyección Fulldome' },
  { label: 'Radioastronomía', value: 'Radioastronomía' },
  { label: 'Divulgación & Talleres', value: 'Divulgación & Talleres' },
  { label: 'Astrofísica & Museo', value: 'Astrofísica & Museo' },
];

const COST_FILTER_OPTIONS: Array<{ label: string; value: CostFilterMode }> = [
  { label: 'Todos los Costos', value: 'all' },
  { label: 'Gratuitos ($0)', value: 'free' },
  { label: 'Hasta $10 USD', value: 'under10' },
  { label: 'Hasta $25 USD', value: 'under25' },
  { label: 'Arancelados', value: 'paid' },
];

const INSTITUTION_FILTER_OPTIONS: Array<{
  label: string;
  value: InstitutionType | 'ALL';
}> = [
  { label: 'Todos los Tipos', value: 'ALL' },
  { label: 'Planetarios', value: 'Planetario' },
  { label: 'Observatorios', value: 'Observatorio' },
  { label: 'Centros de Divulgación', value: 'Centro de Divulgación' },
  { label: 'Radiotelescopios', value: 'Radiotelescopio' },
];

export default function App() {
  // 1. Estado de Cuota de Google Maps Platform (Tier 1 & Tier 2 Defense)
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [googleMapsApiKey, setGoogleMapsApiKey] = useState<string>(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
      (typeof process !== 'undefined' && process.env?.GOOGLE_MAPS_PLATFORM_KEY) ||
      ''
  );

  // 2. Estado del Catálogo de Centros Científicos (CRUD)
  const [centers, setCenters] = useState<ScienceCenter[]>(INITIAL_SCIENCE_CENTERS);
  const [loadingCenters, setLoadingCenters] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [selectedCenterId, setSelectedCenterId] = useState<string>(
    INITIAL_SCIENCE_CENTERS[0]?.id || ''
  );

  // 3. Estado de Filtros Combinables
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activityFilter, setActivityFilter] = useState<ActivityType | 'ALL'>('ALL');
  const [costFilter, setCostFilter] = useState<CostFilterMode>('all');
  const [institutionFilter, setInstitutionFilter] = useState<
    InstitutionType | 'ALL'
  >('ALL');

  // 4. Estado de Modales CRUD y Documentación SQL
  const [isFormModalOpen, setIsFormModalOpen] = useState<boolean>(false);
  const [editingCenter, setEditingCenter] = useState<ScienceCenter | null>(null);
  const [isArchModalOpen, setIsArchModalOpen] = useState<boolean>(false);

  // 5. Estado del Módulo Dinámico (Planificador de Expedición)
  const [plannerCenterIds, setPlannerCenterIds] = useState<string[]>([
    INITIAL_SCIENCE_CENTERS[0].id,
    INITIAL_SCIENCE_CENTERS[1].id,
  ]);

  // 6. Estado de NASA APOD (Consumido desde Backend /api/apod)
  const [apod, setApod] = useState<NasaApodData | null>(null);
  const [loadingApod, setLoadingApod] = useState<boolean>(true);
  const [apodError, setApodError] = useState<string | null>(null);
  const [apodDate, setApodDate] = useState<string>('');

  // 7. Prompt externo para disparar consultas contextualizadas en Gemini
  const [externalGeminiPrompt, setExternalGeminiPrompt] = useState<string | null>(
    null
  );

  // Listener de cuota Google Maps Platform
  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () =>
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // Cargar configuración pública y catálogo desde el servidor
  const fetchCenters = useCallback(async () => {
    setLoadingCenters(true);
    setCatalogError(null);
    try {
      const response = await fetch('/api/centers');
      if (!response.ok) {
        throw new Error(`Error HTTP ${response.status} al cargar el catálogo.`);
      }
      const data = (await response.json()) as ScienceCenter[];
      if (Array.isArray(data) && data.length > 0) {
        setCenters(data);
        setSelectedCenterId((prev) =>
          data.some((c) => c.id === prev) ? prev : data[0].id
        );
      }
    } catch (err) {
      setCatalogError(
        err instanceof Error
          ? err.message
          : 'No se pudo sincronizar el catálogo con el servidor.'
      );
    } finally {
      setLoadingCenters(false);
    }
  }, []);

  const fetchPublicConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const cfg = (await res.json()) as { googleMapsApiKey?: string };
        if (cfg.googleMapsApiKey) {
          setGoogleMapsApiKey(cfg.googleMapsApiKey);
        }
      }
    } catch {
      // Usa la variable compilada por Vite si /api/config no responde
    }
  }, []);

  // Cargar NASA APOD desde el proxy del servidor (/api/apod)
  const fetchApod = useCallback(
    async (dateOverride?: string, simulateError = false) => {
      setLoadingApod(true);
      setApodError(null);
      try {
        const params = new URLSearchParams();
        const targetDate = dateOverride !== undefined ? dateOverride : apodDate;
        if (targetDate) {
          params.set('date', targetDate);
        }
        if (simulateError) {
          params.set('simulateError', '1');
        }
        const query = params.toString();
        const res = await fetch(`/api/apod${query ? `?${query}` : ''}`);
        const payload = (await res.json()) as NasaApodData & { error?: string };

        if (!res.ok || payload.error) {
          throw new Error(
            payload.error ||
              `Error HTTP ${res.status} al consultar NASA APOD desde el servidor.`
          );
        }

        setApod(payload);
      } catch (err) {
        setApod(null);
        setApodError(
          err instanceof Error
            ? err.message
            : 'Fallo al obtener la publicación astronómica del día.'
        );
      } finally {
        setLoadingApod(false);
      }
    },
    [apodDate]
  );

  useEffect(() => {
    fetchPublicConfig();
    fetchCenters();
    fetchApod('');
  }, []);

  // Centros filtrados dinámicamente
  const filteredCenters = useMemo(
    () =>
      filterCenters(centers, {
        search: searchQuery,
        activityType: activityFilter,
        costMode: costFilter,
        institutionType: institutionFilter,
      }),
    [centers, searchQuery, activityFilter, costFilter, institutionFilter]
  );

  const selectedCenter = useMemo(
    () =>
      filteredCenters.find((c) => c.id === selectedCenterId) ||
      centers.find((c) => c.id === selectedCenterId) ||
      filteredCenters[0] ||
      null,
    [filteredCenters, centers, selectedCenterId]
  );

  // Operaciones CRUD completas contra el backend
  const handleSaveCenter = async (
    input: ScienceCenterInput,
    existingId?: string
  ) => {
    const isUpdate = Boolean(existingId);
    const url = isUpdate ? `/api/centers/${existingId}` : '/api/centers';
    const method = isUpdate ? 'PUT' : 'POST';

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    const data = (await response.json()) as ScienceCenter & { error?: string };
    if (!response.ok || data.error) {
      throw new Error(data.error || 'No se pudo guardar el centro científico.');
    }

    if (isUpdate) {
      setCenters((prev) => prev.map((c) => (c.id === data.id ? data : c)));
    } else {
      setCenters((prev) => [data, ...prev]);
    }
    setSelectedCenterId(data.id);
  };

  const handleDeleteCenter = async (centerId: string) => {
    const response = await fetch(`/api/centers/${centerId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errData = (await response.json()) as { error?: string };
      throw new Error(errData.error || 'No se pudo eliminar el centro.');
    }

    setCenters((prev) => {
      const remaining = prev.filter((c) => c.id !== centerId);
      if (selectedCenterId === centerId && remaining.length > 0) {
        setSelectedCenterId(remaining[0].id);
      }
      return remaining;
    });
    setPlannerCenterIds((prev) => prev.filter((id) => id !== centerId));
  };

  const handleTogglePlannerCenter = (centerId: string) => {
    setPlannerCenterIds((prev) =>
      prev.includes(centerId)
        ? prev.filter((id) => id !== centerId)
        : [...prev, centerId]
    );
  };

  const handleAskGeminiAndScroll = (promptText: string) => {
    setExternalGeminiPrompt(promptText);
    document
      .getElementById('asistente-gemini')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setActivityFilter('ALL');
    setCostFilter('all');
    setInstitutionFilter('ALL');
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col">
      {/* Banner obligatorio de defensa de cuota de Google Maps Platform (Case A) */}
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Bar Contract: Estricto contrato de 1 fila y 3 zonas separadas por gap-8 */}
      <header className="flex items-center justify-between gap-8 px-6 py-4 border-b border-slate-800/90 bg-[#0B0F17]/95 sticky top-0 z-40">
        {/* Zona 1: Un único elemento de texto de marca */}
        <a
          href="#catalogo-mapa"
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          ScienceMap AI
        </a>

        {/* Zona 2: 5 enlaces de navegación concisos en una sola línea */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
        >
          <a
            href="#catalogo-mapa"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Mapa y Catálogo
          </a>
          <a
            href="#planificador-expedicion"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Planificador
          </a>
          <a
            href="#nasa-apod-section"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            NASA APOD
          </a>
          <a
            href="#asistente-gemini"
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Asistente IA
          </a>
          <button
            type="button"
            onClick={() => setIsArchModalOpen(true)}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Arquitectura SQL
          </button>
        </nav>

        {/* Zona 3: 1 acción primaria */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              setEditingCenter(null);
              setIsFormModalOpen(true);
            }}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-500 rounded-lg hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
          >
            Registrar Centro
          </button>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-8 flex-1">
        {/* Hero / Cabecera de Consola Científica */}
        <section
          aria-label="Introducción y métricas del catálogo científico"
          className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
        >
          <div className="lg:col-span-7 space-y-2.5">
            <div className="text-xs font-mono text-cyan-400">
              RED IBEROAMERICANA DE PLANETARIOS, OBSERVATORIOS Y RADIOASTRONOMÍA
            </div>
            <h1
              className="text-2xl sm:text-3xl font-bold text-white tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Exploración Geoespacial, Catálogo Científico y Asistencia Astrofísica
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
              Gestiona establecimientos astronómicos, actividades, horarios, entradas y servicios con persistencia en servidor, mapa interactivo de Google Maps, calculador de expediciones y conexión en tiempo real con Gemini AI y NASA APOD.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setEditingCenter(null);
                  setIsFormModalOpen(true);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo Centro Científico</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleAskGeminiAndScroll(
                    '¿Qué centros registrados ofrecen observación astronómica?'
                  )
                }
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 inline-flex items-center gap-1.5 transition-colors max-w-full"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">
                  ¿Qué centros ofrecen observación astronómica?
                </span>
              </button>
              <button
                type="button"
                onClick={() => setIsArchModalOpen(true)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Database className="w-3.5 h-3.5 text-amber-400" />
                <span>Ver Esquema SQL Supabase & Render</span>
              </button>
            </div>
          </div>

          {/* Métricas de Telemetría del Catálogo */}
          <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4">
              <div className="text-[11px] font-mono text-slate-400">
                ESTACIONES ACTIVAS
              </div>
              <div className="text-2xl font-mono tabular-nums font-bold text-white mt-1">
                {centers.length}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                {filteredCenters.length} visibles en filtro
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4">
              <div className="text-[11px] font-mono text-slate-400">
                ACCESO GRATUITO
              </div>
              <div className="text-2xl font-mono tabular-nums font-bold text-emerald-400 mt-1">
                {centers.filter((c) => c.cost === 0).length}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Observatorios $0 USD
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 col-span-2 sm:col-span-1">
              <div className="text-[11px] font-mono text-slate-400">
                CIELO BORTLE CLASE 1
              </div>
              <div className="text-2xl font-mono tabular-nums font-bold text-amber-400 mt-1">
                {centers.filter((c) => c.bortleClass === 1).length}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Cielos oscuros certificados
              </div>
            </div>
          </div>
        </section>

        {/* SECCIÓN 1: Barra de Filtros Combinables (Tipo de Actividad + Costo + Institución + Búsqueda) */}
        <section
          id="catalogo-mapa"
          aria-label="Filtros combinables del catálogo y mapa interactivo"
          className="space-y-5"
        >
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-cyan-400">
                  01. CATÁLOGO ADMINISTRABLE Y CARTOGRAFÍA GOOGLE MAPS
                </div>
                <h2 className="text-lg font-bold text-white mt-0.5">
                  Explorador de Planetarios, Observatorios y Centros Científicos
                </h2>
              </div>

              <div className="flex items-center gap-2 text-xs">
                {(searchQuery ||
                  activityFilter !== 'ALL' ||
                  costFilter !== 'all' ||
                  institutionFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Limpiar Filtros</span>
                  </button>
                )}
                <span className="font-mono tabular-nums text-slate-400">
                  Mostrando {filteredCenters.length} de {centers.length} centros
                </span>
              </div>
            </div>

            {/* Controles de Filtro Combinables */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
              {/* Búsqueda por texto */}
              <div className="md:col-span-4 relative">
                <label htmlFor="catalog-search-input" className="sr-only">
                  Buscar por nombre, ciudad, país o servicio
                </label>
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="catalog-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar centro, ciudad, telescopio o actividad..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Filtro por Tipo de Actividad */}
              <div className="md:col-span-3">
                <label htmlFor="filter-activity-select" className="sr-only">
                  Filtrar por tipo de actividad
                </label>
                <select
                  id="filter-activity-select"
                  value={activityFilter}
                  onChange={(e) =>
                    setActivityFilter(e.target.value as ActivityType | 'ALL')
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  {ACTIVITY_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Actividad: {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filtro por Costo */}
              <div className="md:col-span-3">
                <label htmlFor="filter-cost-select" className="sr-only">
                  Filtrar por costo de entrada
                </label>
                <select
                  id="filter-cost-select"
                  value={costFilter}
                  onChange={(e) =>
                    setCostFilter(e.target.value as CostFilterMode)
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  {COST_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Costo: {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filtro por Tipo de Institución */}
              <div className="md:col-span-2">
                <label htmlFor="filter-institution-select" className="sr-only">
                  Filtrar por tipo de institución
                </label>
                <select
                  id="filter-institution-select"
                  value={institutionFilter}
                  onChange={(e) =>
                    setInstitutionFilter(e.target.value as InstitutionType | 'ALL')
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  {INSTITUTION_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Botones segmentados rápidos de actividad y costo */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80 text-xs">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800/80">
                {ACTIVITY_FILTER_OPTIONS.map((opt) => {
                  const active = activityFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setActivityFilter(opt.value)}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-cyan-500 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800/80">
                {COST_FILTER_OPTIONS.map((opt) => {
                  const active = costFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCostFilter(opt.value)}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {catalogError && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-200 text-xs"
            >
              {catalogError}
            </div>
          )}

          {/* Consola Principal Dividida: Mapa Interactivo + Catálogo (7 cols) y Panel de Inspección Detallada (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Columna Izquierda: Mapa Interactivo + Tarjetas del Catálogo (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              <InteractiveMapPanel
                apiKey={googleMapsApiKey}
                centers={filteredCenters}
                selectedCenter={selectedCenter}
                onSelectCenter={(center) => setSelectedCenterId(center.id)}
                onEditCenter={(center) => {
                  setEditingCenter(center);
                  setIsFormModalOpen(true);
                }}
                onAddToPlanner={(center) => handleTogglePlannerCenter(center.id)}
                onAskGeminiAboutCenter={(center) =>
                  handleAskGeminiAndScroll(
                    ` Cuéntame en detalle qué actividades, horarios, costos y equipamiento ofrece ${center.name} en ${center.city}, ${center.country}.`
                  )
                }
                plannerCenterIds={plannerCenterIds}
              />

              {/* Listado de Tarjetas del Catálogo Administrable (Zero-Pill Metadata Discipline) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-mono text-slate-400">
                    CATÁLOGO DE ESTABLECIMIENTOS ({filteredCenters.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCenter(null);
                      setIsFormModalOpen(true);
                    }}
                    className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Centro</span>
                  </button>
                </div>

                {loadingCenters ? (
                  <div className="p-8 rounded-xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
                    Cargando catálogo de centros científicos...
                  </div>
                ) : filteredCenters.length === 0 ? (
                  <div className="p-8 rounded-xl bg-slate-900/80 border border-slate-800 text-center space-y-3">
                    <Filter className="w-7 h-7 text-slate-500 mx-auto" />
                    <div className="text-sm font-semibold text-slate-200">
                      No hay centros que coincidan con los filtros seleccionados
                    </div>
                    <p className="text-xs text-slate-400">
                      Prueba combinando otro tipo de actividad o restableciendo el filtro de costo.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors"
                    >
                      Restablecer Filtros
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {filteredCenters.map((center) => {
                      const isSelected = selectedCenter?.id === center.id;
                      const inPlanner = plannerCenterIds.includes(center.id);

                      return (
                        <article
                          key={center.id}
                          className={`rounded-xl border p-4 transition-colors flex flex-col justify-between ${
                            isSelected
                              ? 'bg-slate-900 border-cyan-500'
                              : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div>
                            {/* Metadatos sin píldoras estáticas (Zero-Pill Discipline) */}
                            <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono text-slate-400">
                              <span className="text-cyan-400">
                                {center.institutionType}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {center.city}, {center.country}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums text-amber-400 font-semibold">
                                {center.cost === 0
                                  ? 'Gratuito ($0)'
                                  : `$${center.cost.toFixed(2)} ${center.currency}`}
                              </span>
                            </div>

                            <h4 className="text-sm font-bold text-white mt-1.5 leading-snug">
                              <button
                                type="button"
                                onClick={() => setSelectedCenterId(center.id)}
                                className="text-left hover:text-cyan-300 transition-colors"
                              >
                                {center.name}
                              </button>
                            </h4>

                            <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-1.5">
                              <span>{center.activityType}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {center.latitude.toFixed(2)}°,{' '}
                                {center.longitude.toFixed(2)}°
                              </span>
                            </div>

                            <p className="text-xs text-slate-300 mt-2 line-clamp-2 leading-relaxed">
                              {center.description}
                            </p>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => setSelectedCenterId(center.id)}
                              className="font-semibold text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                              <span>Ver en Mapa y Ficha</span>
                            </button>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleTogglePlannerCenter(center.id)
                                }
                                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                                  inPlanner
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-slate-800 text-slate-300 hover:text-white'
                                }`}
                              >
                                {inPlanner ? 'En Ruta' : '+ Ruta'}
                              </button>
                              <button
                                type="button"
                                aria-label={`Editar ${center.name}`}
                                onClick={() => {
                                  setEditingCenter(center);
                                  setIsFormModalOpen(true);
                                }}
                                className="p-1 text-slate-400 hover:text-white"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Columna Derecha: Panel de Inspección Detallada y CRUD (5 cols) */}
            <div className="lg:col-span-5 lg:sticky lg:top-20">
              <CenterDetailDrawer
                center={selectedCenter}
                onEdit={(center) => {
                  setEditingCenter(center);
                  setIsFormModalOpen(true);
                }}
                onDelete={handleDeleteCenter}
                onTogglePlanner={(center) =>
                  handleTogglePlannerCenter(center.id)
                }
                onAskGemini={(center) =>
                  handleAskGeminiAndScroll(
                    `¿Qué actividades, horarios, costos de entrada y equipamiento ofrece ${center.name}?`
                  )
                }
                isInPlanner={
                  selectedCenter
                    ? plannerCenterIds.includes(selectedCenter.id)
                    : false
                }
              />
            </div>
          </div>
        </section>

        {/* SECCIÓN 2: Módulo Dinámico (Calculador de Presupuesto, Ruta y Comparador Horario) */}
        <ExpeditionPlanner
          allCenters={centers}
          selectedCenterIds={plannerCenterIds}
          onToggleCenterId={handleTogglePlannerCenter}
          onAskGeminiAboutPlan={handleAskGeminiAndScroll}
        />

        {/* SECCIÓN 3: Desafío Adicional — Imagen Astronómica del Día (NASA APOD) */}
        <NasaApodSection
          apod={apod}
          loading={loadingApod}
          error={apodError}
          selectedDate={apodDate}
          onDateChange={(newDate) => {
            setApodDate(newDate);
            fetchApod(newDate, false);
          }}
          onRefresh={(simulateErr = false) =>
            fetchApod(apodDate, simulateErr)
          }
          onAskGeminiAboutApod={() =>
            handleAskGeminiAndScroll(
              '¿Qué explica la publicación astronómica del día?'
            )
          }
        />

        {/* SECCIÓN 4: Asistente Inteligente con la API de Gemini */}
        <GeminiAssistantPanel
          centers={centers}
          apod={apod}
          externalPrompt={externalGeminiPrompt}
          onClearExternalPrompt={() => setExternalGeminiPrompt(null)}
        />
      </main>

      {/* Pie de Página Limpio */}
      <footer className="border-t border-slate-800/80 bg-[#0B0F17] px-6 py-5 mt-8">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            <span className="font-semibold text-slate-200">ScienceMap AI</span>
            <span aria-hidden="true"> · </span>
            <span>
              Catálogo Científico con Supabase, Google Maps Platform, Gemini API y NASA APOD
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setIsArchModalOpen(true)}
              className="text-cyan-400 hover:underline font-medium"
            >
              Esquema SQL Supabase y Guía Render
            </button>
            <a
              href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-200 underline"
            >
              Google Maps Platform Terms
            </a>
          </div>
        </div>
      </footer>

      {/* Modal CRUD de Creación y Edición */}
      <CenterFormModal
        isOpen={isFormModalOpen}
        editingCenter={editingCenter}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingCenter(null);
        }}
        onSave={handleSaveCenter}
      />

      {/* Modal de Arquitectura, Esquema SQL Supabase y Guía GitHub/Render */}
      <ArchitectureDocsModal
        isOpen={isArchModalOpen}
        onClose={() => setIsArchModalOpen(false)}
      />
    </div>
  );
}
