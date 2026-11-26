import React, { useEffect, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map,
  Pin,
  useApiLoadingStatus,
  APILoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  Compass,
  ExternalLink,
  Layers,
  MapPin,
  Navigation,
  Plus,
  Sparkles,
} from 'lucide-react';
import { ScienceCenter } from '../types/science.ts';

interface InteractiveMapPanelProps {
  apiKey: string;
  centers: ScienceCenter[];
  selectedCenter: ScienceCenter | null;
  onSelectCenter: (center: ScienceCenter) => void;
  onEditCenter: (center: ScienceCenter) => void;
  onAddToPlanner: (center: ScienceCenter) => void;
  onAskGeminiAboutCenter: (center: ScienceCenter) => void;
  plannerCenterIds: string[];
}

interface CameraControllerProps {
  selectedCenter: ScienceCenter | null;
}

const CameraController: React.FC<CameraControllerProps> = ({ selectedCenter }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !selectedCenter) return;
    map.panTo({
      lat: selectedCenter.latitude,
      lng: selectedCenter.longitude,
    });
  }, [map, selectedCenter]);

  return null;
};

const MapCanvasInner: React.FC<{
  centers: ScienceCenter[];
  selectedCenter: ScienceCenter | null;
  onSelectCenter: (center: ScienceCenter) => void;
  onEditCenter: (center: ScienceCenter) => void;
  onAddToPlanner: (center: ScienceCenter) => void;
  onAskGeminiAboutCenter: (center: ScienceCenter) => void;
  plannerCenterIds: string[];
}> = ({
  centers,
  selectedCenter,
  onSelectCenter,
  onEditCenter,
  onAddToPlanner,
  onAskGeminiAboutCenter,
  plannerCenterIds,
}) => {
  const status = useApiLoadingStatus();
  const [infoWindowOpen, setInfoWindowOpen] = useState<boolean>(false);

  const defaultCenter = selectedCenter
    ? { lat: selectedCenter.latitude, lng: selectedCenter.longitude }
    : { lat: -12.0, lng: -65.0 };

  if (
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <FallbackTelemetryProjection
        centers={centers}
        selectedCenter={selectedCenter}
        onSelectCenter={onSelectCenter}
      />
    );
  }

  return (
    <div className="relative w-full h-full min-h-[420px]">
      <Map
        mapId="DEMO_MAP_ID"
        defaultZoom={3}
        defaultCenter={defaultCenter}
        gestureHandling="greedy"
        disableDefaultUI={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="w-full h-full"
      >
        <CameraController selectedCenter={selectedCenter} />

        {centers.map((center) => {
          const isSelected = selectedCenter?.id === center.id;
          const isFree = center.cost === 0;

          return (
            <AdvancedMarker
              key={center.id}
              position={{ lat: center.latitude, lng: center.longitude }}
              title={`${center.name} (${center.city}, ${center.country})`}
              onClick={() => {
                onSelectCenter(center);
                setInfoWindowOpen(true);
              }}
            >
              <Pin
                background={isSelected ? '#06B6D4' : isFree ? '#10B981' : '#F59E0B'}
                borderColor={isSelected ? '#CFFAFE' : '#0F172A'}
                glyphColor="#07090E"
                scale={isSelected ? 1.25 : 1.05}
              />
            </AdvancedMarker>
          );
        })}

        {selectedCenter && infoWindowOpen && (
          <InfoWindow
            position={{
              lat: selectedCenter.latitude,
              lng: selectedCenter.longitude,
            }}
            maxWidth={340}
            pixelOffset={[0, -38]}
            onCloseClick={() => setInfoWindowOpen(false)}
          >
            <div className="text-slate-900 p-1 text-left font-sans">
              <div className="text-[11px] font-mono text-slate-500">
                <span>{selectedCenter.institutionType}</span>
                <span aria-hidden="true"> · </span>
                <span>
                  {selectedCenter.city}, {selectedCenter.country}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-950 mt-0.5 leading-snug">
                {selectedCenter.name}
              </h3>

              <div className="text-xs text-slate-700 mt-1.5 space-y-1">
                <p>
                  <strong className="font-semibold">Actividad:</strong>{' '}
                  {selectedCenter.activityType}
                </p>
                <p>
                  <strong className="font-semibold">Entrada base:</strong>{' '}
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {selectedCenter.cost === 0
                      ? 'Gratuito ($0 USD)'
                      : `$${selectedCenter.cost.toFixed(2)} ${selectedCenter.currency}`}
                  </span>
                </p>
                <p className="text-[11px] text-slate-600">
                  <strong className="font-semibold">Dirección:</strong>{' '}
                  {selectedCenter.address}
                </p>
                {selectedCenter.schedules?.[0] && (
                  <p className="text-[11px] text-slate-600">
                    <strong className="font-semibold">Horario:</strong>{' '}
                    {selectedCenter.schedules[0].days} ({selectedCenter.schedules[0].hours})
                  </p>
                )}
                <p className="text-[11px] text-slate-600">
                  <strong className="font-semibold">Contacto:</strong>{' '}
                  {selectedCenter.contact}
                </p>
              </div>

              <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => onAddToPlanner(selectedCenter)}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-cyan-600 text-white rounded hover:bg-cyan-700 transition-colors whitespace-nowrap shrink-0"
                >
                  {plannerCenterIds.includes(selectedCenter.id)
                    ? 'En Ruta Científica'
                    : '+ Sumar a Ruta'}
                </button>
                <button
                  type="button"
                  onClick={() => onAskGeminiAboutCenter(selectedCenter)}
                  className="px-2.5 py-1 text-[11px] font-medium bg-slate-900 text-white rounded hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Consultar IA
                </button>
                <button
                  type="button"
                  onClick={() => onEditCenter(selectedCenter)}
                  className="px-2 py-1 text-[11px] font-medium text-slate-700 hover:text-slate-950 underline whitespace-nowrap shrink-0"
                >
                  Editar
                </button>
              </div>
            </div>
          </InfoWindow>
        )}
      </Map>
    </div>
  );
};

/**
 * Vista cartográfica geodésica interactiva de respaldo si el navegador o sandbox
 * restringe la carga de tiles externos. Mantiene los marcadores 100% interactivos.
 */
const FallbackTelemetryProjection: React.FC<{
  centers: ScienceCenter[];
  selectedCenter: ScienceCenter | null;
  onSelectCenter: (center: ScienceCenter) => void;
}> = ({ centers, selectedCenter, onSelectCenter }) => {
  return (
    <div className="relative w-full h-full min-h-[420px] bg-[#080C14] flex flex-col justify-between p-5 overflow-hidden">
      {/* Retícula de coordenadas científicas */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, #1e293b 1px, transparent 1px), linear-gradient(to bottom, #1e293b 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative z-10 flex items-center justify-between border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
          <Compass className="w-4 h-4 text-cyan-400" />
          <span>PROYECCIÓN GEODÉSICA WGS84</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{centers.length} ESTACIONES ACTIVAS</span>
        </div>
        {selectedCenter && (
          <div className="text-xs font-mono tabular-nums text-cyan-400">
            LAT {selectedCenter.latitude.toFixed(4)}° / LNG{' '}
            {selectedCenter.longitude.toFixed(4)}°
          </div>
        )}
      </div>

      {/* Mapa vectorial interactivo con posiciones normalizadas */}
      <div className="relative z-10 my-auto py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {centers.map((center) => {
          const isSelected = selectedCenter?.id === center.id;
          return (
            <button
              key={center.id}
              type="button"
              onClick={() => onSelectCenter(center)}
              className={`text-left p-3.5 rounded-lg border transition-colors ${
                isSelected
                  ? 'bg-cyan-950/50 border-cyan-500 text-slate-100'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>{center.institutionType}</span>
                <span className="tabular-nums text-cyan-400">
                  {center.latitude.toFixed(2)}°, {center.longitude.toFixed(2)}°
                </span>
              </div>
              <div className="font-semibold text-sm text-slate-100 mt-1 truncate">
                {center.name}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {center.city}, {center.country} ·{' '}
                <span className="font-mono tabular-nums text-slate-200">
                  {center.cost === 0 ? 'Gratuito' : `$${center.cost} USD`}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="relative z-10 text-xs font-mono text-slate-400 flex items-center justify-between pt-3 border-t border-slate-800/80">
        <span>Selecciona cualquier marcador para inspeccionar horarios, entradas y actividades</span>
        <span className="tabular-nums">Escala Bortle 1–9</span>
      </div>
    </div>
  );
};

export const InteractiveMapPanel: React.FC<InteractiveMapPanelProps> = ({
  apiKey,
  centers,
  selectedCenter,
  onSelectCenter,
  onEditCenter,
  onAddToPlanner,
  onAskGeminiAboutCenter,
  plannerCenterIds,
}) => {
  return (
    <section
      aria-label="Mapa Interactivo de Centros Científicos"
      className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden flex flex-col"
    >
      {/* Barra superior de selección rápida de marcadores en el mapa */}
      <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-[#0B0F17]">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="font-semibold text-slate-100">
            Cartografía Científica Google Maps
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-400">
            {centers.length} ubicaciones visibles
          </span>
        </div>

        {/* Selector rápido de marcadores (garantiza accesibilidad por teclado y lector de pantalla) */}
        <div
          role="group"
          aria-label="Marcadores de centros científicos en el mapa"
          className="flex items-center gap-1.5 overflow-x-auto max-w-full py-0.5"
        >
          {centers.map((center) => {
            const active = selectedCenter?.id === center.id;
            return (
              <button
                key={center.id}
                type="button"
                onClick={() => onSelectCenter(center)}
                aria-pressed={active}
                className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {center.city}: {center.name.split('—')[0].trim()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Lienzo del Mapa Google Maps (con altura explícita CF2) */}
      <div className="w-full h-[430px] relative bg-[#07090E]">
        {apiKey ? (
          <APIProvider apiKey={apiKey} libraries={['marker']}>
            <MapCanvasInner
              centers={centers}
              selectedCenter={selectedCenter}
              onSelectCenter={onSelectCenter}
              onEditCenter={onEditCenter}
              onAddToPlanner={onAddToPlanner}
              onAskGeminiAboutCenter={onAskGeminiAboutCenter}
              plannerCenterIds={plannerCenterIds}
            />
          </APIProvider>
        ) : (
          <FallbackTelemetryProjection
            centers={centers}
            selectedCenter={selectedCenter}
            onSelectCenter={onSelectCenter}
          />
        )}
      </div>

      {/* Pie de telemetría del marcador seleccionado */}
      {selectedCenter && (
        <div className="px-4 py-3 bg-[#0B0F17] border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-300">
            <Navigation className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="font-semibold text-white">{selectedCenter.name}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="font-mono tabular-nums text-cyan-400">
              {selectedCenter.latitude.toFixed(4)}°, {selectedCenter.longitude.toFixed(4)}°
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="font-mono tabular-nums text-slate-400">
              Altitud: {selectedCenter.altitudeMeters} m
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="font-mono tabular-nums text-amber-400">
              Cielo Bortle {selectedCenter.bortleClass}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAddToPlanner(selectedCenter)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-cyan-400" />
              <span>
                {plannerCenterIds.includes(selectedCenter.id)
                  ? 'En Planificador'
                  : 'Añadir al Planificador'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onAskGeminiAboutCenter(selectedCenter)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Preguntar a Gemini</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
