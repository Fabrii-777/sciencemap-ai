import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapPin,
  Navigation,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { ScienceCenter } from '../types/science.ts';

interface InteractiveMapPanelProps {
  centers: ScienceCenter[];
  selectedCenter: ScienceCenter | null;
  onSelectCenter: (center: ScienceCenter) => void;
  onEditCenter: (center: ScienceCenter) => void;
  onAddToPlanner: (center: ScienceCenter) => void;
  onAskGeminiAboutCenter: (center: ScienceCenter) => void;
  plannerCenterIds: string[];
}

function createAstronomicalMarkerIcon(isSelected: boolean, isFree: boolean): L.DivIcon {
  const fillColor = isSelected ? '#06B6D4' : isFree ? '#10B981' : '#F59E0B';
  const ringColor = isSelected ? '#CFFAFE' : '#0F172A';
  const size = isSelected ? 36 : 28;
  const pulseHtml = isSelected
    ? `<span style="position:absolute;inset:-6px;border-radius:9999px;border:2px solid #22D3EE;opacity:0.65;pointer-events:none;"></span>`
    : '';

  const html = `
    <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
      ${pulseHtml}
      <svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 4px 8px rgba(0,0,0,0.65));">
        <path d="M16 2C9.92487 2 5 6.92487 5 13C5 21.25 16 30 16 30C16 30 27 21.25 27 13C27 6.92487 22.0751 2 16 2Z" fill="${fillColor}" stroke="${ringColor}" stroke-width="2.2"/>
        <circle cx="16" cy="13" r="4.5" fill="#07090E"/>
      </svg>
    </div>
  `;

  return L.divIcon({
    className: 'sciencemap-marker-icon',
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size - 2],
  });
}

export const InteractiveMapPanel: React.FC<InteractiveMapPanelProps> = ({
  centers,
  selectedCenter,
  onSelectCenter,
  onEditCenter,
  onAddToPlanner,
  onAskGeminiAboutCenter,
  plannerCenterIds,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const [infoOverlayOpen, setInfoOverlayOpen] = useState<boolean>(true);
  const [tileLayerMode, setTileLayerMode] = useState<'dark' | 'standard'>('dark');
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // Inicializar mapa Leaflet con OpenStreetMap
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = selectedCenter ? selectedCenter.latitude : -15.0;
    const initialLng = selectedCenter ? selectedCenter.longitude : -65.0;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 3,
      minZoom: 2,
      maxZoom: 18,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    const darkTiles = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19,
      }
    );

    darkTiles.addTo(map);
    tileLayerRef.current = darkTiles;

    const markersGroup = L.layerGroup().addTo(map);
    markersLayerRef.current = markersGroup;
    mapInstanceRef.current = map;

    // Asegurar cálculo de dimensiones de contenedor
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Cambiar entre capa oscura astronómica (OSM + Carto Dark Matter) y OpenStreetMap estándar
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const newLayer =
      tileLayerMode === 'dark'
        ? L.tileLayer(
            'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
            {
              attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors &copy; CARTO',
              subdomains: 'abcd',
              maxZoom: 19,
            }
          )
        : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
            maxZoom: 19,
          });

    newLayer.addTo(map);
    tileLayerRef.current = newLayer;
  }, [tileLayerMode]);

  // Renderizar y sincronizar los marcadores con latitude y longitude de cada centro científico
  useEffect(() => {
    const markersGroup = markersLayerRef.current;
    if (!markersGroup) return;

    markersGroup.clearLayers();

    centers.forEach((center) => {
      const isSelected = selectedCenter?.id === center.id;
      const isFree = center.cost === 0;
      const icon = createAstronomicalMarkerIcon(isSelected, isFree);

      const marker = L.marker([center.latitude, center.longitude], {
        icon,
        title: `${center.name} (${center.city}, ${center.country})`,
        alt: center.name,
      });

      marker.on('click', () => {
        onSelectCenter(center);
        setInfoOverlayOpen(true);
      });

      marker.addTo(markersGroup);
    });
  }, [centers, selectedCenter, onSelectCenter]);

  // Desplazar suavemente la cámara hacia el centro seleccionado
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedCenter) return;

    map.panTo([selectedCenter.latitude, selectedCenter.longitude], {
      animate: true,
      duration: 0.6,
    });
  }, [selectedCenter]);

  const handleFitAllMarkers = () => {
    const map = mapInstanceRef.current;
    if (!map || centers.length === 0) return;
    const bounds = L.latLngBounds(
      centers.map((c) => [c.latitude, c.longitude] as [number, number])
    );
    map.fitBounds(bounds, { padding: [44, 44], maxZoom: 6 });
  };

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
            Cartografía Científica OpenStreetMap &amp; Leaflet
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-400">
            {centers.length} ubicaciones visibles
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleFitAllMarkers}
            className="px-2.5 py-1 text-xs rounded-md font-mono bg-slate-800/90 text-cyan-300 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Ver Red Completa
          </button>
          <button
            type="button"
            onClick={() =>
              setTileLayerMode((prev) => (prev === 'dark' ? 'standard' : 'dark'))
            }
            className="px-2.5 py-1 text-xs rounded-md font-mono bg-slate-800/90 text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {tileLayerMode === 'dark' ? 'Capa: Astronómica' : 'Capa: OSM Estándar'}
          </button>
        </div>
      </div>

      {/* Selector rápido de marcadores por teclado y clic */}
      <div
        role="group"
        aria-label="Marcadores de centros científicos en el mapa"
        className="px-4 py-2 bg-[#080B11] border-b border-slate-800/80 flex items-center gap-1.5 overflow-x-auto max-w-full"
      >
        {centers.map((center) => {
          const active = selectedCenter?.id === center.id;
          return (
            <button
              key={center.id}
              type="button"
              onClick={() => {
                onSelectCenter(center);
                setInfoOverlayOpen(true);
              }}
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

      {/* Lienzo del Mapa Leaflet + OpenStreetMap con altura explícita */}
      <div className="w-full h-[430px] relative bg-[#07090E]">
        <div
          ref={mapContainerRef}
          className="w-full h-full z-10"
          aria-label="Lienzo cartográfico interactivo Leaflet OpenStreetMap"
        />

        {/* Leyenda de marcadores astronómicos */}
        <div className="absolute bottom-3 left-3 z-20 pointer-events-none bg-[#0B0F17]/90 border border-slate-800 rounded-lg px-3 py-1.5 flex items-center gap-3 text-[11px] font-mono text-slate-300 shadow-lg">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" />
            <span>Seleccionado</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
            <span>Gratuito ($0)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
            <span>Arancelado</span>
          </span>
        </div>

        {/* Ventana flotante oscura con el detalle del centro seleccionado al hacer clic en su marcador */}
        {selectedCenter && infoOverlayOpen && (
          <div
            role="dialog"
            aria-label={`Detalle en mapa de ${selectedCenter.name}`}
            className="absolute top-3 right-3 z-20 w-80 max-w-[calc(100%-1.5rem)] bg-[#0B0F17]/95 border border-slate-700/90 rounded-xl p-3.5 shadow-2xl text-left text-slate-100 backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-[11px] font-mono text-cyan-400">
                <span>{selectedCenter.institutionType}</span>
                <span aria-hidden="true"> · </span>
                <span>
                  {selectedCenter.city}, {selectedCenter.country}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setInfoOverlayOpen(false)}
                aria-label="Cerrar tarjeta del marcador"
                className="p-1 text-slate-400 hover:text-white rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <h3 className="text-sm font-bold text-white mt-0.5 leading-snug">
              {selectedCenter.name}
            </h3>

            <div className="text-xs text-slate-300 mt-2 space-y-1">
              <p>
                <strong className="font-semibold text-slate-200">Actividad:</strong>{' '}
                {selectedCenter.activityType}
              </p>
              <p>
                <strong className="font-semibold text-slate-200">Entrada base:</strong>{' '}
                <span className="font-mono tabular-nums font-semibold text-amber-400">
                  {selectedCenter.cost === 0
                    ? 'Gratuito ($0 USD)'
                    : `$${selectedCenter.cost.toFixed(2)} ${selectedCenter.currency}`}
                </span>
              </p>
              <p className="text-[11px] text-slate-400">
                <strong className="font-semibold text-slate-300">Coordenadas:</strong>{' '}
                <span className="font-mono tabular-nums text-cyan-300">
                  {selectedCenter.latitude.toFixed(4)}°,{' '}
                  {selectedCenter.longitude.toFixed(4)}°
                </span>
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                <strong className="font-semibold text-slate-300">Dirección:</strong>{' '}
                {selectedCenter.address}
              </p>
              {selectedCenter.schedules?.[0] && (
                <p className="text-[11px] text-slate-400">
                  <strong className="font-semibold text-slate-300">Horario:</strong>{' '}
                  {selectedCenter.schedules[0].days} ({selectedCenter.schedules[0].hours})
                </p>
              )}
              <p className="text-[11px] text-slate-400 truncate">
                <strong className="font-semibold text-slate-300">Contacto:</strong>{' '}
                {selectedCenter.contact}
              </p>
            </div>

            <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-slate-800">
              <button
                type="button"
                onClick={() => onAddToPlanner(selectedCenter)}
                className="px-2.5 py-1 text-[11px] font-semibold bg-cyan-500 text-slate-950 rounded hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
              >
                {plannerCenterIds.includes(selectedCenter.id)
                  ? 'En Ruta Científica'
                  : '+ Sumar a Ruta'}
              </button>
              <button
                type="button"
                onClick={() => onAskGeminiAboutCenter(selectedCenter)}
                className="px-2.5 py-1 text-[11px] font-medium bg-slate-800 text-slate-100 rounded hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                Consultar IA
              </button>
              <button
                type="button"
                onClick={() => onEditCenter(selectedCenter)}
                className="px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-white underline whitespace-nowrap shrink-0"
              >
                Editar
              </button>
            </div>
          </div>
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
