import {
  ActivityType,
  CostFilterMode,
  ExpeditionGroupConfig,
  InstitutionType,
  ScienceCenter,
  ScienceCenterInput,
} from '../types/science.ts';

export interface CatalogFilterCriteria {
  search?: string;
  activityType?: ActivityType | 'ALL';
  institutionType?: InstitutionType | 'ALL';
  costMode?: CostFilterMode;
  maxCost?: number | null;
}

/**
 * Filtra centros científicos combinando tipo de actividad, modalidad de costo,
 * tipo de institución y búsqueda textual.
 */
export function filterCenters(
  centers: ScienceCenter[],
  criteria: CatalogFilterCriteria
): ScienceCenter[] {
  const searchNorm = (criteria.search ?? '').trim().toLowerCase();
  const activityFilter = criteria.activityType ?? 'ALL';
  const institutionFilter = criteria.institutionType ?? 'ALL';
  const costMode = criteria.costMode ?? 'all';
  const maxCost = criteria.maxCost ?? null;

  return centers.filter((center) => {
    // 1. Filtro por tipo de actividad (principal o incluida en sub-actividades)
    if (activityFilter !== 'ALL') {
      const matchesPrimary = center.activityType === activityFilter;
      const matchesSubActivity = center.activities?.some(
        (act) => act.category === activityFilter
      );
      if (!matchesPrimary && !matchesSubActivity) {
        return false;
      }
    }

    // 2. Filtro por tipo de institución
    if (institutionFilter !== 'ALL' && center.institutionType !== institutionFilter) {
      return false;
    }

    // 3. Filtro por modalidad de costo
    if (costMode === 'free' && center.cost > 0) {
      return false;
    }
    if (costMode === 'paid' && center.cost <= 0) {
      return false;
    }
    if (costMode === 'under10' && center.cost > 10) {
      return false;
    }
    if (costMode === 'under25' && center.cost > 25) {
      return false;
    }
    if (maxCost !== null && !Number.isNaN(maxCost) && center.cost > maxCost) {
      return false;
    }

    // 4. Búsqueda textual
    if (searchNorm.length > 0) {
      const haystack = [
        center.name,
        center.city,
        center.country,
        center.address,
        center.activityType,
        center.institutionType,
        center.description,
        ...(center.services ?? []),
        ...(center.activities?.map((a) => a.title) ?? []),
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(searchNorm)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Valida los campos obligatorios de un centro científico antes de crear o actualizar.
 */
export function validateCenterInput(input: Partial<ScienceCenterInput>): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (!input.name || input.name.trim().length < 3) {
    errors.name = 'El nombre debe tener al menos 3 caracteres.';
  }
  if (!input.address || input.address.trim().length < 5) {
    errors.address = 'La dirección completa es obligatoria.';
  }
  if (!input.city || input.city.trim().length < 2) {
    errors.city = 'La ciudad es obligatoria.';
  }
  if (!input.country || input.country.trim().length < 2) {
    errors.country = 'El país es obligatorio.';
  }
  if (!input.contact || input.contact.trim().length < 5) {
    errors.contact = 'El contacto (teléfono, correo o sitio web) es obligatorio.';
  }
  if (
    typeof input.latitude !== 'number' ||
    Number.isNaN(input.latitude) ||
    input.latitude < -90 ||
    input.latitude > 90
  ) {
    errors.latitude = 'La latitud debe ser un número válido entre -90 y 90.';
  }
  if (
    typeof input.longitude !== 'number' ||
    Number.isNaN(input.longitude) ||
    input.longitude < -180 ||
    input.longitude > 180
  ) {
    errors.longitude = 'La longitud debe ser un número válido entre -180 y 180.';
  }
  if (!input.activityType) {
    errors.activityType = 'Selecciona un tipo de actividad principal.';
  }
  if (
    typeof input.cost !== 'number' ||
    Number.isNaN(input.cost) ||
    input.cost < 0
  ) {
    errors.cost = 'El costo debe ser un número mayor o igual a 0.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Calcula la distancia geodésica entre dos coordenadas usando la fórmula de Haversine (km).
 */
export function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Radio medio terrestre en km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export interface CenterCostBreakdown {
  centerId: string;
  centerName: string;
  city: string;
  adultUnitCost: number;
  studentUnitCost: number;
  childUnitCost: number;
  seniorUnitCost: number;
  ticketsSubtotal: number;
  guidedSupplement: number;
  totalCenterCost: number;
  estimatedMinutes: number;
  availableOnPreferredDay: boolean;
  scheduleSummary: string;
}

export interface ExpeditionPlanResult {
  totalVisitors: number;
  totalCostUSD: number;
  averageCostPerPersonUSD: number;
  totalRouteDistanceKm: number;
  totalDurationHours: number;
  averageBortleClass: number;
  centerBreakdowns: CenterCostBreakdown[];
}

/**
 * Calcula el presupuesto real, ruta geodésica, duración estimada y compatibilidad
 * horaria para un grupo de visitantes y una selección de centros científicos.
 */
export function calculateExpeditionPlan(
  selectedCenters: ScienceCenter[],
  config: ExpeditionGroupConfig
): ExpeditionPlanResult {
  const adults = Math.max(0, Math.floor(config.adults || 0));
  const students = Math.max(0, Math.floor(config.students || 0));
  const children = Math.max(0, Math.floor(config.children || 0));
  const seniors = Math.max(0, Math.floor(config.seniors || 0));
  const totalVisitors = adults + students + children + seniors;

  if (selectedCenters.length === 0 || totalVisitors === 0) {
    return {
      totalVisitors,
      totalCostUSD: 0,
      averageCostPerPersonUSD: 0,
      totalRouteDistanceKm: 0,
      totalDurationHours: 0,
      averageBortleClass: 0,
      centerBreakdowns: [],
    };
  }

  const centerBreakdowns: CenterCostBreakdown[] = selectedCenters.map((center) => {
    const generalTicket = center.tickets?.find((t) => t.category === 'general');
    const studentTicket = center.tickets?.find((t) => t.category === 'student');
    const childTicket = center.tickets?.find((t) => t.category === 'child');
    const seniorTicket = center.tickets?.find((t) => t.category === 'senior');

    const adultUnitCost = generalTicket ? generalTicket.price : center.cost;
    const studentUnitCost = studentTicket
      ? studentTicket.price
      : Math.round(adultUnitCost * 0.6 * 100) / 100;
    const childUnitCost = childTicket
      ? childTicket.price
      : Math.round(adultUnitCost * 0.4 * 100) / 100;
    const seniorUnitCost = seniorTicket
      ? seniorTicket.price
      : Math.round(adultUnitCost * 0.5 * 100) / 100;

    const ticketsSubtotal =
      adults * adultUnitCost +
      students * studentUnitCost +
      children * childUnitCost +
      seniors * seniorUnitCost;

    // Suplemento por sesión de observación guiada con telescopio si aplica
    const guidedSupplement =
      config.includeGuidedObserving && center.cost > 0
        ? Math.round(totalVisitors * 2.5 * 100) / 100
        : 0;

    const totalCenterCost =
      Math.round((ticketsSubtotal + guidedSupplement) * 100) / 100;

    const estimatedMinutes =
      center.activities && center.activities.length > 0
        ? center.activities.reduce((acc, act) => acc + (act.durationMinutes || 60), 0)
        : 90;

    const schedulesText = (center.schedules ?? [])
      .map((s) => `${s.days} (${s.hours})`)
      .join(' · ');

    const lowerDays = schedulesText.toLowerCase();
    const availableOnPreferredDay =
      config.preferredDay === 'Fin de Semana'
        ? lowerDays.includes('sábado') ||
          lowerDays.includes('domingo') ||
          lowerDays.includes('todos')
        : lowerDays.includes('lunes') ||
          lowerDays.includes('martes') ||
          lowerDays.includes('miércoles') ||
          lowerDays.includes('jueves') ||
          lowerDays.includes('viernes');

    return {
      centerId: center.id,
      centerName: center.name,
      city: `${center.city}, ${center.country}`,
      adultUnitCost,
      studentUnitCost,
      childUnitCost,
      seniorUnitCost,
      ticketsSubtotal: Math.round(ticketsSubtotal * 100) / 100,
      guidedSupplement,
      totalCenterCost,
      estimatedMinutes,
      availableOnPreferredDay,
      scheduleSummary: schedulesText || 'Horario sujeto a reserva previa',
    };
  });

  let totalRouteDistanceKm = 0;
  for (let i = 0; i < selectedCenters.length - 1; i++) {
    const curr = selectedCenters[i];
    const next = selectedCenters[i + 1];
    totalRouteDistanceKm += calculateHaversineDistanceKm(
      curr.latitude,
      curr.longitude,
      next.latitude,
      next.longitude
    );
  }
  totalRouteDistanceKm = Math.round(totalRouteDistanceKm * 10) / 10;

  const totalCostUSD =
    Math.round(
      centerBreakdowns.reduce((sum, item) => sum + item.totalCenterCost, 0) * 100
    ) / 100;

  const totalMinutes = centerBreakdowns.reduce(
    (sum, item) => sum + item.estimatedMinutes,
    0
  );
  const totalDurationHours = Math.round((totalMinutes / 60) * 10) / 10;

  const averageBortleClass =
    Math.round(
      (selectedCenters.reduce((sum, c) => sum + (c.bortleClass || 4), 0) /
        selectedCenters.length) *
        10
    ) / 10;

  return {
    totalVisitors,
    totalCostUSD,
    averageCostPerPersonUSD:
      Math.round((totalCostUSD / totalVisitors) * 100) / 100,
    totalRouteDistanceKm,
    totalDurationHours,
    averageBortleClass,
    centerBreakdowns,
  };
}
