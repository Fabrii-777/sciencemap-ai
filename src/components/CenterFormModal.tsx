import React, { useEffect, useState } from 'react';
import { AlertCircle, Plus, Save, Trash2, X } from 'lucide-react';
import {
  ActivityType,
  CenterActivity,
  CenterSchedule,
  CenterTicket,
  InstitutionType,
  ScienceCenter,
  ScienceCenterInput,
} from '../types/science.ts';
import { validateCenterInput } from '../utils/catalogLogic.ts';

interface CenterFormModalProps {
  isOpen: boolean;
  editingCenter: ScienceCenter | null;
  onClose: () => void;
  onSave: (input: ScienceCenterInput, existingId?: string) => Promise<void>;
}

const IMAGE_PRESETS = [
  {
    label: 'Cúpula de Observatorio Nocturno',
    url: '/src/assets/images/observatory_dome_night_1795698799782.jpg',
  },
  {
    label: 'Domo de Proyección Planetario 8K',
    url: '/src/assets/images/planetarium_projection_dome_1795698798804.jpg',
  },
  {
    label: 'Arreglo de Radiotelescopios',
    url: '/src/assets/images/radio_telescope_array_1795698798551.jpg',
  },
];

const ACTIVITY_TYPES: ActivityType[] = [
  'Observación Astronómica',
  'Proyección Fulldome',
  'Radioastronomía',
  'Divulgación & Talleres',
  'Astrofísica & Museo',
];

const INSTITUTION_TYPES: InstitutionType[] = [
  'Planetario',
  'Observatorio',
  'Centro de Divulgación',
  'Radiotelescopio',
];

export const CenterFormModal: React.FC<CenterFormModalProps> = ({
  isOpen,
  editingCenter,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [institutionType, setInstitutionType] =
    useState<InstitutionType>('Observatorio');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [address, setAddress] = useState('');
  const [contact, setContact] = useState('');
  const [latitude, setLatitude] = useState('-31.4165');
  const [longitude, setLongitude] = useState('-64.1986');
  const [activityType, setActivityType] = useState<ActivityType>(
    'Observación Astronómica'
  );
  const [cost, setCost] = useState('0');
  const [altitudeMeters, setAltitudeMeters] = useState('450');
  const [bortleClass, setBortleClass] = useState('4');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(IMAGE_PRESETS[0].url);
  const [servicesText, setServicesText] = useState(
    'Telescopios Reflectores, Guía Astronómico, Acceso PMR, Estacionamiento'
  );

  const [activities, setActivities] = useState<CenterActivity[]>([]);
  const [schedules, setSchedules] = useState<CenterSchedule[]>([]);
  const [tickets, setTickets] = useState<CenterTicket[]>([]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingCenter) {
      setName(editingCenter.name);
      setInstitutionType(editingCenter.institutionType);
      setCity(editingCenter.city);
      setCountry(editingCenter.country);
      setAddress(editingCenter.address);
      setContact(editingCenter.contact);
      setLatitude(String(editingCenter.latitude));
      setLongitude(String(editingCenter.longitude));
      setActivityType(editingCenter.activityType);
      setCost(String(editingCenter.cost));
      setAltitudeMeters(String(editingCenter.altitudeMeters ?? 100));
      setBortleClass(String(editingCenter.bortleClass ?? 4));
      setDescription(editingCenter.description);
      setImageUrl(editingCenter.imageUrl || IMAGE_PRESETS[0].url);
      setServicesText((editingCenter.services ?? []).join(', '));
      setActivities(
        editingCenter.activities?.length
          ? [...editingCenter.activities]
          : [
              {
                id: `act-${Date.now()}`,
                title: 'Observación Nocturna Guiada',
                category: editingCenter.activityType,
                durationMinutes: 60,
                minAge: 6,
                requiresReservation: false,
              },
            ]
      );
      setSchedules(
        editingCenter.schedules?.length
          ? [...editingCenter.schedules]
          : [
              {
                days: 'Martes a Domingo',
                hours: '10:00 – 19:00',
                notes: 'Funciones y visitas guiadas',
              },
            ]
      );
      setTickets(
        editingCenter.tickets?.length
          ? [...editingCenter.tickets]
          : [
              {
                label: 'Entrada General',
                category: 'general',
                price: editingCenter.cost,
                description: 'Acceso completo a instalaciones',
              },
            ]
      );
    } else {
      setName('');
      setInstitutionType('Observatorio');
      setCity('');
      setCountry('');
      setAddress('');
      setContact('');
      setLatitude('-31.4165');
      setLongitude('-64.1986');
      setActivityType('Observación Astronómica');
      setCost('0');
      setAltitudeMeters('450');
      setBortleClass('3');
      setDescription('');
      setImageUrl(IMAGE_PRESETS[0].url);
      setServicesText(
        'Telescopios Reflectores, Guía Astronómico, Acceso PMR, Estacionamiento'
      );
      setActivities([
        {
          id: `act-${Date.now()}`,
          title: 'Observación Astronómica con Telescopio Principal',
          category: 'Observación Astronómica',
          durationMinutes: 75,
          minAge: 6,
          requiresReservation: true,
        },
      ]);
      setSchedules([
        {
          days: 'Martes a Domingo',
          hours: '10:00 – 20:00',
          notes: 'Sesiones nocturnas desde las 19:00',
        },
      ]);
      setTickets([
        {
          label: 'Entrada General',
          category: 'general',
          price: 0,
          description: 'Acceso a domo y terraza de observación',
        },
      ]);
    }
    setErrors({});
  }, [editingCenter, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericLat = parseFloat(latitude);
    const numericLng = parseFloat(longitude);
    const numericCost = parseFloat(cost);
    const numericAlt = parseInt(altitudeMeters, 10) || 100;
    const numericBortle = Math.min(9, Math.max(1, parseInt(bortleClass, 10) || 4));

    const payload: ScienceCenterInput = {
      name: name.trim(),
      institutionType,
      city: city.trim(),
      country: country.trim(),
      address: address.trim(),
      contact: contact.trim(),
      latitude: numericLat,
      longitude: numericLng,
      activityType,
      cost: numericCost,
      currency: 'USD',
      description:
        description.trim() ||
        `Centro científico especializado en ${activityType.toLowerCase()} ubicado en ${city.trim()}, ${country.trim()}.`,
      imageUrl,
      altitudeMeters: numericAlt,
      bortleClass: numericBortle,
      activities: activities.filter((a) => a.title.trim().length > 0),
      schedules: schedules.filter((s) => s.days.trim().length > 0),
      tickets: tickets.map((t) => ({
        ...t,
        price: t.category === 'general' && tickets.length === 1 ? numericCost : Number(t.price),
      })),
      services: servicesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    const validation = validateCenterInput(payload);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    try {
      await onSave(payload, editingCenter?.id);
      onClose();
    } catch (err) {
      setErrors({
        form:
          err instanceof Error
            ? err.message
            : 'No se pudo guardar el centro científico.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-center-title"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-[#0B0F17] border border-slate-800 rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Cabecera */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2
              id="modal-center-title"
              className="text-base font-bold text-slate-100"
            >
              {editingCenter
                ? `Editar Centro Científico: ${editingCenter.name}`
                : 'Registrar Nuevo Centro Científico en Catálogo'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Gestiona datos geoespaciales, actividades, horarios, tarifas de entradas y servicios.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Formulario CRUD */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-xs">
          {Object.keys(errors).length > 0 && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-rose-950/50 border border-rose-800/70 text-rose-200 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-semibold">
                  Verifica los siguientes campos obligatorios:
                </div>
                <ul className="list-disc list-inside text-rose-300 space-y-0.5">
                  {Object.values(errors).map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Bloque 1: Identificación y Clasificación */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="center-name"
                className="block font-medium text-slate-300 mb-1"
              >
                Nombre del Establecimiento *
              </label>
              <input
                id="center-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Observatorio Astronómico de Córdoba"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label
                htmlFor="center-institution-type"
                className="block font-medium text-slate-300 mb-1"
              >
                Tipo de Institución *
              </label>
              <select
                id="center-institution-type"
                value={institutionType}
                onChange={(e) =>
                  setInstitutionType(e.target.value as InstitutionType)
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {INSTITUTION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="center-activity-type"
                className="block font-medium text-slate-300 mb-1"
              >
                Tipo de Actividad Principal *
              </label>
              <select
                id="center-activity-type"
                value={activityType}
                onChange={(e) => setActivityType(e.target.value as ActivityType)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {ACTIVITY_TYPES.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="center-city"
                className="block font-medium text-slate-300 mb-1"
              >
                Ciudad / Localidad *
              </label>
              <input
                id="center-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Ej. Córdoba"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label
                htmlFor="center-country"
                className="block font-medium text-slate-300 mb-1"
              >
                País *
              </label>
              <input
                id="center-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Ej. Argentina"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="center-address"
                className="block font-medium text-slate-300 mb-1"
              >
                Dirección Completa *
              </label>
              <input
                id="center-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ej. Laprida 854, Barrio Observatorio, X5000 Córdoba"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="center-contact"
                className="block font-medium text-slate-300 mb-1"
              >
                Contacto (Teléfono, Email y/o Sitio Web) *
              </label>
              <input
                id="center-contact"
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Ej. +54 351 433-1064 · difusion@oac.unc.edu.ar · oac.unc.edu.ar"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Bloque 2: Coordenadas Geográficas y Costo */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800">
            <div>
              <label
                htmlFor="center-lat"
                className="block font-medium text-slate-300 mb-1"
              >
                Latitud (-90 a 90) *
              </label>
              <input
                id="center-lat"
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label
                htmlFor="center-lng"
                className="block font-medium text-slate-300 mb-1"
              >
                Longitud (-180 a 180) *
              </label>
              <input
                id="center-lng"
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label
                htmlFor="center-cost"
                className="block font-medium text-slate-300 mb-1"
              >
                Costo Base (USD, 0=Gratis) *
              </label>
              <input
                id="center-cost"
                type="number"
                step="0.5"
                min="0"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label
                htmlFor="center-bortle"
                className="block font-medium text-slate-300 mb-1"
              >
                Calidad Cielo (Bortle 1–9)
              </label>
              <input
                id="center-bortle"
                type="number"
                min="1"
                max="9"
                value={bortleClass}
                onChange={(e) => setBortleClass(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Bloque 3: Descripción, Imagen y Servicios */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div>
              <label
                htmlFor="center-description"
                className="block font-medium text-slate-300 mb-1"
              >
                Descripción Científica y Equipamiento
              </label>
              <textarea
                id="center-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe los telescopios, domo, salas de exposición e historia del centro..."
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="center-image"
                  className="block font-medium text-slate-300 mb-1"
                >
                  Fotografía de Referencia
                </label>
                <select
                  id="center-image"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  {IMAGE_PRESETS.map((preset) => (
                    <option key={preset.url} value={preset.url}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="center-services"
                  className="block font-medium text-slate-300 mb-1"
                >
                  Servicios (separados por coma)
                </label>
                <input
                  id="center-services"
                  type="text"
                  value={servicesText}
                  onChange={(e) => setServicesText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          {/* Bloque 4: Horarios y Actividades */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
            {/* Actividades */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200">
                  Actividades Específicas
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setActivities([
                      ...activities,
                      {
                        id: `act-${Date.now()}`,
                        title: 'Nueva Actividad Científica',
                        category: activityType,
                        durationMinutes: 60,
                        minAge: 6,
                        requiresReservation: false,
                      },
                    ])
                  }
                  className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Añadir</span>
                </button>
              </div>
              {activities.map((act, idx) => (
                <div
                  key={act.id}
                  className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label={`Título de actividad ${idx + 1}`}
                      value={act.title}
                      onChange={(e) => {
                        const copy = [...activities];
                        copy[idx] = { ...act, title: e.target.value };
                        setActivities(copy);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-slate-100"
                    />
                    {activities.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Quitar actividad ${idx + 1}`}
                        onClick={() =>
                          setActivities(activities.filter((_, i) => i !== idx))
                        }
                        className="p-1 text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Categoría de actividad ${idx + 1}`}
                      value={act.category}
                      onChange={(e) => {
                        const copy = [...activities];
                        copy[idx] = {
                          ...act,
                          category: e.target.value as ActivityType,
                        };
                        setActivities(copy);
                      }}
                      className="flex-1 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-slate-200"
                    >
                      {ACTIVITY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      aria-label={`Duración en minutos actividad ${idx + 1}`}
                      value={act.durationMinutes}
                      onChange={(e) => {
                        const copy = [...activities];
                        copy[idx] = {
                          ...act,
                          durationMinutes: parseInt(e.target.value, 10) || 60,
                        };
                        setActivities(copy);
                      }}
                      className="w-20 px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-slate-200"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Horarios */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200">
                  Horarios de Atención
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSchedules([
                      ...schedules,
                      {
                        days: 'Sábados y Domingos',
                        hours: '11:00 – 21:00',
                        notes: 'Observación nocturna',
                      },
                    ])
                  }
                  className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Añadir</span>
                </button>
              </div>
              {schedules.map((sched, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      aria-label={`Días de atención ${idx + 1}`}
                      value={sched.days}
                      onChange={(e) => {
                        const copy = [...schedules];
                        copy[idx] = { ...sched, days: e.target.value };
                        setSchedules(copy);
                      }}
                      placeholder="Ej. Martes a Viernes"
                      className="flex-1 px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-slate-100"
                    />
                    <input
                      type="text"
                      aria-label={`Rango horario ${idx + 1}`}
                      value={sched.hours}
                      onChange={(e) => {
                        const copy = [...schedules];
                        copy[idx] = { ...sched, hours: e.target.value };
                        setSchedules(copy);
                      }}
                      placeholder="10:00 – 18:00"
                      className="w-28 px-2 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-slate-100"
                    />
                    {schedules.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Quitar horario ${idx + 1}`}
                        onClick={() =>
                          setSchedules(schedules.filter((_, i) => i !== idx))
                        }
                        className="p-1 text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Botones de Acción */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-cyan-500 hover:bg-cyan-400 transition-colors inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {submitting
                  ? 'Guardando...'
                  : editingCenter
                  ? 'Guardar Cambios'
                  : 'Registrar Centro Científico'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
