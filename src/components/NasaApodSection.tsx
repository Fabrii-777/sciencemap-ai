import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  RefreshCw,
  Sparkles,
  Telescope,
  Video,
} from 'lucide-react';
import { NasaApodData } from '../types/science.ts';

interface NasaApodSectionProps {
  apod: NasaApodData | null;
  loading: boolean;
  error: string | null;
  selectedDate: string;
  onDateChange: (date: string) => void;
  onRefresh: (simulateError?: boolean) => void;
  onAskGeminiAboutApod: () => void;
}

const HISTORICAL_HIGHLIGHTS = [
  { label: 'Publicación Actual (NASA)', date: '' },
  { label: 'Pilares de la Creación JWST', date: '2024-10-16' },
  { label: 'Galaxia de Andrómeda M31', date: '2024-09-18' },
  { label: 'Nebulosa de Orión en Infrarrojo', date: '2024-11-12' },
];

export const NasaApodSection: React.FC<NasaApodSectionProps> = ({
  apod,
  loading,
  error,
  selectedDate,
  onDateChange,
  onRefresh,
  onAskGeminiAboutApod,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="nasa-apod-section"
      aria-label="Imagen Astronómica del Día de la NASA (APOD)"
      className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden"
    >
      {/* Barra superior con controles de fecha y recarga */}
      <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 bg-[#0B0F17]">
        <div>
          <div className="text-xs font-mono text-amber-400">
            03. DESAFÍO ADICIONAL · API OFICIAL NASA APOD (PROXY BACKEND)
          </div>
          <h2 className="text-lg font-bold text-slate-100 mt-0.5">
            Publicación Astronómica del Día — NASA APOD
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Consumida desde el servidor Express (/api/apod) para proteger la API Key de la NASA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Selector de archivo histórico o fecha actual */}
          <div className="flex items-center gap-1.5">
            <label htmlFor="apod-date-picker" className="text-slate-400 font-mono">
              FECHA:
            </label>
            <input
              id="apod-date-picker"
              type="date"
              max="2025-12-31"
              min="1995-06-16"
              value={selectedDate}
              onChange={(e) => {
                setImgFailed(false);
                onDateChange(e.target.value);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setImgFailed(false);
              onRefresh(false);
            }}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
            <span>Actualizar APOD</span>
          </button>

          {apod && !error && (
            <button
              type="button"
              onClick={onAskGeminiAboutApod}
              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Explicar con Gemini AI</span>
            </button>
          )}
        </div>
      </div>

      {/* Botones rápidos de fechas destacadas de archivo NASA */}
      <div className="px-6 py-2.5 bg-slate-950/60 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400 font-mono mr-1">ARCHIVO NASA:</span>
          {HISTORICAL_HIGHLIGHTS.map((item) => {
            const active = selectedDate === item.date;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setImgFailed(false);
                  onDateChange(item.date);
                }}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onRefresh(true)}
          className="text-[11px] font-mono text-slate-400 hover:text-rose-300 underline whitespace-nowrap shrink-0"
        >
          Probar estado de error real (503)
        </button>
      </div>

      {/* Estado 1: Cargando (Loading State Visible) */}
      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="p-12 text-center space-y-3"
        >
          <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin mx-auto" />
          <div className="text-sm font-semibold text-slate-200">
            Consultando telemetría de NASA APOD desde el servidor...
          </div>
          <p className="text-xs font-mono text-slate-400">
            GET /api/apod → api.nasa.gov/planetary/apod
          </p>
        </div>
      )}

      {/* Estado 2: Error Real Visible (Sin datos inventados ni simulados) */}
      {!loading && error && (
        <div
          role="alert"
          className="p-8 m-6 rounded-xl bg-rose-950/40 border border-rose-800/80 text-rose-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-rose-200">
                Fallo en la Petición a NASA APOD API
              </h3>
              <p className="text-xs text-rose-300 mt-1 leading-relaxed">
                {error}
              </p>
              <p className="text-[11px] font-mono text-rose-400/90 mt-1.5">
                Política de integridad científica: no se muestran datos simulados ni inventados cuando falla la API oficial.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onRefresh(false)}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors whitespace-nowrap shrink-0"
          >
            Reintentar Conexión Oficial
          </button>
        </div>
      )}

      {/* Estado 3: Datos Reales de NASA APOD */}
      {!loading && !error && apod && (
        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Medio Visual: Imagen o Video (7 cols) */}
          <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col justify-center min-h-[340px] relative">
            {apod.media_type === 'video' ? (
              <div className="w-full h-full min-h-[340px] flex flex-col">
                <iframe
                  src={apod.url}
                  title={apod.title}
                  className="w-full flex-1 min-h-[320px] border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
                <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-cyan-300 font-mono">
                    <Video className="w-4 h-4" />
                    <span>Contenido Multimedia en Video (NASA APOD)</span>
                  </span>
                  <a
                    href={apod.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>Abrir fuente original</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : !imgFailed && apod.url ? (
              <img
                src={apod.url}
                alt={apod.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full max-h-[520px] object-cover"
              />
            ) : (
              <div className="p-8 text-center space-y-3">
                <Telescope className="w-10 h-10 text-cyan-400 mx-auto" />
                <div className="text-sm font-semibold text-slate-200">
                  {apod.title}
                </div>
                <a
                  href={apod.hdurl || apod.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:underline font-mono"
                >
                  <span>Ver recurso de alta resolución en servidor NASA</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* Metadatos Científicos y Explicación (5 cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-slate-950/70 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-cyan-400">
                <Calendar className="w-3.5 h-3.5" />
                <span className="tabular-nums">FECHA OFICIAL: {apod.date}</span>
                <span aria-hidden="true">·</span>
                <span>TIPO: {apod.media_type.toUpperCase()}</span>
              </div>

              <h3 className="text-xl font-bold text-white leading-snug">
                {apod.title}
              </h3>

              <div className="text-xs text-slate-400 font-mono">
                <span>CRÉDITO / FUENTE: </span>
                <span className="text-slate-200">
                  {apod.copyright
                    ? apod.copyright.replace(/\n/g, ' ').trim()
                    : 'NASA / Dominio Público Científico'}
                </span>
              </div>

              <div className="border-t border-slate-800 pt-3">
                <div className="text-[11px] font-mono text-slate-400 mb-1.5">
                  DESCRIPCIÓN Y CONTEXTO ASTROFÍSICO
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-h-72 overflow-y-auto pr-1">
                  {apod.explanation}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
              {(apod.hdurl || apod.url) && (
                <a
                  href={apod.hdurl || apod.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
                >
                  <span>Archivo Original NASA</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              <button
                type="button"
                onClick={onAskGeminiAboutApod}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 inline-flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>¿Qué explica la publicación astronómica del día?</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
