export type InstitutionType =
  | 'Planetario'
  | 'Observatorio'
  | 'Centro de Divulgación'
  | 'Radiotelescopio';

export type ActivityType =
  | 'Observación Astronómica'
  | 'Proyección Fulldome'
  | 'Radioastronomía'
  | 'Divulgación & Talleres'
  | 'Astrofísica & Museo';

export type CostFilterMode = 'all' | 'free' | 'paid' | 'under10' | 'under25';

export interface CenterActivity {
  id: string;
  title: string;
  category: ActivityType;
  durationMinutes: number;
  minAge: number;
  requiresReservation: boolean;
}

export interface CenterSchedule {
  days: string;
  hours: string;
  notes: string;
}

export interface CenterTicket {
  label: string;
  category: 'general' | 'student' | 'child' | 'senior';
  price: number;
  description: string;
}

export interface ScienceCenter {
  id: string;
  name: string;
  institutionType: InstitutionType;
  city: string;
  country: string;
  address: string;
  contact: string;
  latitude: number;
  longitude: number;
  activityType: ActivityType;
  cost: number;
  currency: string;
  description: string;
  imageUrl: string;
  altitudeMeters: number;
  bortleClass: number;
  activities: CenterActivity[];
  schedules: CenterSchedule[];
  tickets: CenterTicket[];
  services: string[];
  updatedAt?: string;
}

export interface ScienceCenterInput {
  name: string;
  institutionType: InstitutionType;
  city: string;
  country: string;
  address: string;
  contact: string;
  latitude: number;
  longitude: number;
  activityType: ActivityType;
  cost: number;
  currency?: string;
  description: string;
  imageUrl?: string;
  altitudeMeters?: number;
  bortleClass?: number;
  activities?: CenterActivity[];
  schedules?: CenterSchedule[];
  tickets?: CenterTicket[];
  services?: string[];
}

export interface NasaApodData {
  date: string;
  title: string;
  explanation: string;
  url: string;
  hdurl?: string;
  media_type: 'image' | 'video' | string;
  copyright?: string;
  service_version?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ExpeditionGroupConfig {
  adults: number;
  students: number;
  children: number;
  seniors: number;
  includeGuidedObserving: boolean;
  preferredDay: 'Entre Semana' | 'Fin de Semana';
}
