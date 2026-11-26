import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Compass,
  Edit3,
  MapPin,
  Phone,
  Plus,
  Sparkles,
  Ticket,
  Trash2,
  Wrench,
} from 'lucide-react';
import { ScienceCenter } from '../types/science.ts';

interface CenterDetailDrawerProps {
  center: ScienceCenter | null;
  onEdit: (center: ScienceCenter) => void;
  onDelete: (centerId: string) => Promise<void>;
  onTogglePlanner: (center: ScienceCenter) => void;
  onAskGemini: (center: ScienceCenter) => void;
  isInPlanner: boolean;
}

export const CenterDetailDrawer: React.FC<CenterDetailDrawerProps> = ({
  center,
  onEdit,
  onDelete,
  onTogglePlanner,
  onAskGemini,
  isInPlanner,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [imgError, setImgError] = useState(false);

  if (!center) {
    return (
      <aside
        aria-label="Detalle del centro seleccionado"
        className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 text-center text-slate-400"
      >
        <Compass className="w-8 h-8 text-slate-600 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-300">
          Selecciona un marcador en el mapa o una tarjeta del catálogo
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Aquí verás sus actividades, horarios, costos de entradas, servicios y contacto.
        </p>
      </aside>
    );
  }

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(center.id);
      setConfirmDelete(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <aside
      aria-label={`Ficha técnica de ${center.name}`}
      className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden flex flex-col"
    >
      {/* Cabecera fotográfica con scrim medido y fallback resiliente */}
      <div className="relative h-48 w-full bg-slate-950 overflow-hidden">
        {!imgError && center.imageUrl ? (
          <img
            src={center.imageUrl}
            alt={`Instalaciones de ${center.name}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-900 via-cyan-950/40 to-slate-950 flex items-center justify-center">
            <Compass className="w-10 h-10 text-cyan-500/40" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#07090E] via-[#07090E]/50 to-transparent" />

        <div className="absolute bottom-3 left-4 right-4">
          <div className="text-xs font-mono text-cyan-300 flex flex-wrap items-center gap-1.5">
            <span>{center.institutionType}</span>
            <span aria-hidden="true">·</span>
            <span>
              {center.city}, {center.country}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {center.cost === 0 ? 'GRATUITO' : `$${center.cost.toFixed(2)} USD`}
            </span>
          </div>
          <h2 className="text-lg font-bold text-white mt-0.5 leading-snug">
            {center.name}
          </h2>
        </div>
      </div>

      {/* Cuerpo técnico del centro */}
      <div className="p-5 space-y-5">
        {/* Resumen y telemetría de ubicación */}
        <div>
          <p className="text-sm text-slate-300 leading-relaxed">
            {center.description}
          </p>

          <div className="mt-4 pt-3 border-t border-slate-800/80 grid grid-cols-3 gap-2 text-left">
            <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5">
              <div className="text-[11px] font-mono text-slate-400">COORDENADAS</div>
              <div className="text-xs font-mono tabular-nums font-semibold text-slate-100 mt-0.5">
                {center.latitude.toFixed(3)}°, {center.longitude.toFixed(3)}°
              </div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5">
              <div className="text-[11px] font-mono text-slate-400">ALTITUD</div>
              <div className="text-xs font-mono tabular-nums font-semibold text-slate-100 mt-0.5">
                {center.altitudeMeters} <span className="text-slate-400">m s.n.m.</span>
              </div>
            </div>
            <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5">
              <div className="text-[11px] font-mono text-slate-400">CIELO NOCTURNO</div>
              <div className="text-xs font-mono tabular-nums font-semibold text-amber-400 mt-0.5">
                Bortle Clase {center.bortleClass}
              </div>
            </div>
          </div>
        </div>

        {/* Dirección y Contacto */}
        <div className="space-y-2 text-xs text-slate-300 border-t border-slate-800/80 pt-4">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-200">Dirección: </span>
              <span>{center.address}</span>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Phone className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-200">Contacto: </span>
              <span>{center.contact}</span>
            </div>
          </div>
        </div>

        {/* Actividades Científicas */}
        <div className="border-t border-slate-800/80 pt-4">
          <h3 className="text-xs font-mono text-slate-400 flex items-center gap-1.5 mb-2.5">
            <Calendar className="w-3.5 h-3.5 text-cyan-400" />
            <span>ACTIVIDADES Y PROGRAMAS ({center.activities.length})</span>
          </h3>
          <div className="space-y-2">
            {center.activities.map((act) => (
              <div
                key={act.id}
                className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80 text-xs"
              >
                <div className="font-semibold text-slate-100">{act.title}</div>
                <div className="text-slate-400 mt-1 font-mono flex flex-wrap items-center gap-1.5">
                  <span>{act.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{act.durationMinutes} min</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Edad +{act.minAge}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {act.requiresReservation ? 'Requiere reserva' : 'Ingreso directo'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Horarios de Atención */}
        <div className="border-t border-slate-800/80 pt-4">
          <h3 className="text-xs font-mono text-slate-400 flex items-center gap-1.5 mb-2.5">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>HORARIOS Y SESIONES</span>
          </h3>
          <div className="space-y-2">
            {center.schedules.map((sched, i) => (
              <div
                key={i}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80 text-xs gap-1"
              >
                <div>
                  <span className="font-semibold text-slate-200">{sched.days}</span>
                  {sched.notes && (
                    <p className="text-[11px] text-slate-400 mt-0.5">{sched.notes}</p>
                  )}
                </div>
                <span className="font-mono tabular-nums text-cyan-300 font-semibold shrink-0">
                  {sched.hours}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tarifas y Entradas */}
        <div className="border-t border-slate-800/80 pt-4">
          <h3 className="text-xs font-mono text-slate-400 flex items-center gap-1.5 mb-2.5">
            <Ticket className="w-3.5 h-3.5 text-amber-400" />
            <span>ENTRADAS Y COSTOS</span>
          </h3>
          <div className="divide-y divide-slate-800/80 border border-slate-800/80 rounded-lg bg-slate-950/70">
            {center.tickets.map((ticket, i) => (
              <div
                key={i}
                className="p-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-200">{ticket.label}</div>
                  {ticket.description && (
                    <div className="text-[11px] text-slate-400">
                      {ticket.description}
                    </div>
                  )}
                </div>
                <div className="font-mono tabular-nums font-bold text-slate-100 shrink-0">
                  {ticket.price === 0
                    ? 'Gratuito'
                    : `$${ticket.price.toFixed(2)} ${center.currency}`}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Servicios e Equipamiento */}
        <div className="border-t border-slate-800/80 pt-4">
          <h3 className="text-xs font-mono text-slate-400 flex items-center gap-1.5 mb-2">
            <Wrench className="w-3.5 h-3.5 text-cyan-400" />
            <span>SERVICIOS E INSTRUMENTACIÓN</span>
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            {center.services.join(' · ')}
          </p>
        </div>

        {/* Acciones CRUD y Módulos */}
        <div className="border-t border-slate-800 pt-4 space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onTogglePlanner(center)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                isInPlanner
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isInPlanner ? 'En Planificador' : 'Sumar a Ruta'}</span>
            </button>

            <button
              type="button"
              onClick={() => onAskGemini(center)}
              className="px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Consultar IA</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => onEdit(center)}
              aria-label={`Editar ${center.name}`}
              className="flex-1 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800/70 hover:bg-slate-800 text-slate-200 border border-slate-700/70 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-400" />
              <span>Editar Centro</span>
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label={`Eliminar ${center.name}`}
                className="px-3 py-2 rounded-lg text-xs font-medium bg-rose-950/40 hover:bg-rose-900/50 text-rose-300 border border-rose-800/50 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="px-2.5 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {isDeleting ? 'Eliminando...' : 'Confirmar Baja'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 whitespace-nowrap shrink-0"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
