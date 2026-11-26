import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CalendarCheck,
  Check,
  Clock,
  Compass,
  DollarSign,
  Route,
  Sparkles,
  Users,
} from 'lucide-react';
import { ExpeditionGroupConfig, ScienceCenter } from '../types/science.ts';
import { calculateExpeditionPlan } from '../utils/catalogLogic.ts';

interface ExpeditionPlannerProps {
  allCenters: ScienceCenter[];
  selectedCenterIds: string[];
  onToggleCenterId: (id: string) => void;
  onAskGeminiAboutPlan: (summaryPrompt: string) => void;
}

export const ExpeditionPlanner: React.FC<ExpeditionPlannerProps> = ({
  allCenters,
  selectedCenterIds,
  onToggleCenterId,
  onAskGeminiAboutPlan,
}) => {
  const [groupConfig, setGroupConfig] = useState<ExpeditionGroupConfig>({
    adults: 2,
    students: 2,
    children: 1,
    seniors: 0,
    includeGuidedObserving: true,
    preferredDay: 'Fin de Semana',
  });

  const selectedCenters = useMemo(
    () => allCenters.filter((c) => selectedCenterIds.includes(c.id)),
    [allCenters, selectedCenterIds]
  );

  const planResult = useMemo(
    () => calculateExpeditionPlan(selectedCenters, groupConfig),
    [selectedCenters, groupConfig]
  );

  const handleConsultGemini = () => {
    const names = selectedCenters.map((c) => c.name).join(', ');
    const prompt = `He calculado un itinerario científico en el Planificador para ${planResult.totalVisitors} personas (${groupConfig.adults} adultos, ${groupConfig.students} estudiantes, ${groupConfig.children} menores, ${groupConfig.seniors} adultos mayores) visitando: ${names}. El presupuesto estimado es de $${planResult.totalCostUSD.toFixed(2)} USD en modalidad "${groupConfig.preferredDay}". ¿Qué recomendaciones logísticas, de vestimenta y orden de actividades nos sugieres para aprovechar al máximo esta visita?`;
    onAskGeminiAboutPlan(prompt);
  };

  return (
    <section
      id="planificador-expedicion"
      aria-label="Módulo Dinámico: Calculador de Presupuesto, Ruta y Disponibilidad Horaria"
      className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden"
    >
      {/* Cabecera */}
      <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 bg-[#0B0F17]">
        <div>
          <div className="text-xs font-mono text-cyan-400">
            02. MÓDULO DINÁMICO DE CÁLCULO CIENTÍFICO Y LOGÍSTICO
          </div>
          <h2 className="text-lg font-bold text-slate-100 mt-0.5">
            Calculador de Presupuesto, Ruta Geodésica y Comparador Horario
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Selecciona los centros a visitar y configura los integrantes del grupo para calcular tarifas reales, distancia acumulada y compatibilidad de horarios.
          </p>
        </div>

        <button
          type="button"
          disabled={selectedCenters.length === 0}
          onClick={handleConsultGemini}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Optimizar Ruta con Gemini AI</span>
        </button>
      </div>

      {/* Cuerpo del Módulo en 2 Columnas */}
      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Columna Izquierda: Parámetros de Entrada del Usuario (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Selección de Centros para la Ruta */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4">
            <h3 className="text-xs font-mono text-slate-400 mb-3 flex items-center justify-between">
              <span>1. ESTACIONES EN TU RUTA ({selectedCenters.length})</span>
              <span className="text-cyan-400">Haz clic para incluir/quitar</span>
            </h3>
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {allCenters.map((center) => {
                const isSelected = selectedCenterIds.includes(center.id);
                return (
                  <button
                    key={center.id}
                    type="button"
                    onClick={() => onToggleCenterId(center.id)}
                    aria-pressed={isSelected}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-cyan-950/50 border-cyan-500/70 text-slate-100'
                        : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{center.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {center.city}, {center.country} ·{' '}
                        <span className="font-mono tabular-nums">
                          {center.cost === 0 ? 'Gratuito' : `$${center.cost} USD`}
                        </span>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-cyan-500 text-slate-950'
                          : 'border border-slate-700'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Configuración de Integrantes del Grupo */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-4">
            <h3 className="text-xs font-mono text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-cyan-400" />
              <span>2. COMPOSICIÓN DEL GRUPO VISITANTE</span>
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label
                  htmlFor="planner-adults"
                  className="block text-slate-300 font-medium mb-1"
                >
                  Adultos (Tarifa General)
                </label>
                <input
                  id="planner-adults"
                  type="number"
                  min="0"
                  max="100"
                  value={groupConfig.adults}
                  onChange={(e) =>
                    setGroupConfig({
                      ...groupConfig,
                      adults: Math.max(0, parseInt(e.target.value, 10) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono tabular-nums text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label
                  htmlFor="planner-students"
                  className="block text-slate-300 font-medium mb-1"
                >
                  Estudiantes / Docentes
                </label>
                <input
                  id="planner-students"
                  type="number"
                  min="0"
                  max="100"
                  value={groupConfig.students}
                  onChange={(e) =>
                    setGroupConfig({
                      ...groupConfig,
                      students: Math.max(0, parseInt(e.target.value, 10) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono tabular-nums text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label
                  htmlFor="planner-children"
                  className="block text-slate-300 font-medium mb-1"
                >
                  Menores (Niños)
                </label>
                <input
                  id="planner-children"
                  type="number"
                  min="0"
                  max="100"
                  value={groupConfig.children}
                  onChange={(e) =>
                    setGroupConfig({
                      ...groupConfig,
                      children: Math.max(0, parseInt(e.target.value, 10) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono tabular-nums text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label
                  htmlFor="planner-seniors"
                  className="block text-slate-300 font-medium mb-1"
                >
                  Adultos Mayores (+60)
                </label>
                <input
                  id="planner-seniors"
                  type="number"
                  min="0"
                  max="100"
                  value={groupConfig.seniors}
                  onChange={(e) =>
                    setGroupConfig({
                      ...groupConfig,
                      seniors: Math.max(0, parseInt(e.target.value, 10) || 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono tabular-nums text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* Opciones de Modalidad y Día */}
            <div className="pt-3 border-t border-slate-800 space-y-3 text-xs">
              <div>
                <span className="block text-slate-300 font-medium mb-1.5">
                  Modalidad de Jornada Preferida
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(['Fin de Semana', 'Entre Semana'] as const).map((dayMode) => (
                    <button
                      key={dayMode}
                      type="button"
                      onClick={() =>
                        setGroupConfig({ ...groupConfig, preferredDay: dayMode })
                      }
                      className={`py-2 px-3 rounded-lg font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        groupConfig.preferredDay === dayMode
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-semibold'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {dayMode}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={groupConfig.includeGuidedObserving}
                  onChange={(e) =>
                    setGroupConfig({
                      ...groupConfig,
                      includeGuidedObserving: e.target.checked,
                    })
                  }
                  className="rounded border-slate-700 bg-slate-900 text-cyan-500 focus:ring-cyan-500"
                />
                <span className="text-slate-300">
                  Incluir suplemento de sesión guiada por telescopio (+$2.50 USD / persona en centros arancelados)
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Columna Derecha: Resultados de Telemetría y Desglose (7 cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
          {/* Tarjetas de Métricas Calculadas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4">
              <div className="text-[11px] font-mono text-slate-400">
                PRESUPUESTO TOTAL
              </div>
              <div className="text-2xl font-mono tabular-nums font-bold text-cyan-400 mt-1">
                ${planResult.totalCostUSD.toFixed(2)}
                <span className="text-xs font-normal text-slate-400 ml-1">
                  USD
                </span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-1">
                Promedio: ${planResult.averageCostPerPersonUSD.toFixed(2)} / pers.
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4">
              <div className="text-[11px] font-mono text-slate-400">
                VISITANTES TOTALES
              </div>
              <div className="text-2xl font-mono tabular-nums font-bold text-slate-100 mt-1">
                {planResult.totalVisitors}
                <span className="text-xs font-normal text-slate-400 ml-1">
                  PERS.
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-1">
                {selectedCenters.length} estaciones
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4">
              <div className="text-[11px] font-mono text-slate-400">
                DISTANCIA DE RUTA
              </div>
              <div className="text-2xl font-mono tabular-nums font-bold text-amber-400 mt-1">
                {planResult.totalRouteDistanceKm.toLocaleString('en-US')}
                <span className="text-xs font-normal text-slate-400 ml-1">
                  KM
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-1">
                Cálculo Haversine
              </div>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4">
              <div className="text-[11px] font-mono text-slate-400">
                TIEMPO DE VISITA
              </div>
              <div className="text-2xl font-mono tabular-nums font-bold text-slate-100 mt-1">
                {planResult.totalDurationHours}
                <span className="text-xs font-normal text-slate-400 ml-1">
                  HRS
                </span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-emerald-400 mt-1">
                Bortle Promedio: {planResult.averageBortleClass}
              </div>
            </div>
          </div>

          {/* Tabla Comparativa de Costos y Disponibilidad Horaria */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl overflow-hidden flex-1">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  DESGLOSE POR CENTRO Y COMPARADOR DE DISPONIBILIDAD (
                  {groupConfig.preferredDay.toUpperCase()})
                </span>
              </h3>
            </div>

            {planResult.centerBreakdowns.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Selecciona al menos un centro científico y un visitante para ver el cálculo detallado.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400 bg-slate-900/50">
                      <th className="py-2.5 px-4">ESTABLECIMIENTO</th>
                      <th className="py-2.5 px-3">TARIFA ADULTO / EST.</th>
                      <th className="py-2.5 px-3">DISPONIBILIDAD ({groupConfig.preferredDay})</th>
                      <th className="py-2.5 px-3 text-right">DURACIÓN</th>
                      <th className="py-2.5 px-4 text-right">SUBTOTAL GRUPO</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {planResult.centerBreakdowns.map((row) => (
                      <tr key={row.centerId} className="hover:bg-slate-900/40">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-100">
                            {row.centerName}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {row.city}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-slate-300">
                          ${row.adultUnitCost.toFixed(2)} / $
                          {row.studentUnitCost.toFixed(2)}
                        </td>
                        <td className="py-3 px-3">
                          <div
                            className={`font-medium ${
                              row.availableOnPreferredDay
                                ? 'text-emerald-400'
                                : 'text-amber-400'
                            }`}
                          >
                            {row.availableOnPreferredDay
                              ? '● Disponible'
                              : '▲ Revisar días específicos'}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 max-w-xs">
                            {row.scheduleSummary}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-300">
                          {row.estimatedMinutes} min
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-cyan-300">
                          ${row.totalCenterCost.toFixed(2)} USD
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
