import { Timestamp } from 'firebase/firestore';

export type ServiceCategory =
  | 'Haircut & Styling'
  | 'Facial & Skincare'
  | 'Nails & Manicure'
  | 'Brows & Lashes';

export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Haircut & Styling',
  'Facial & Skincare',
  'Nails & Manicure',
  'Brows & Lashes',
];

export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  price: number;
  priceSuffix: string; // e.g. "" or "+"
  durationMinutes: number;
  description: string;
  imageUrl: string;
  active: boolean;
  order: number;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  photoUrl: string;
  serviceIds: string[];
  workingDays: number[]; // 0 = Sunday ... 6 = Saturday
  active: boolean;
  order: number;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  order: number;
  createdAt?: Timestamp | Date;
}

export interface Review {
  id: string;
  clientName: string;
  rating: number;
  comment: string;
  serviceName: string;
  dateLabel: string;
  approved: boolean;
  createdAt?: Timestamp | Date;
}

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  referenceCode: string;
  serviceId: string;
  serviceName: string;
  servicePrice: number;
  servicePriceSuffix: string;
  serviceDuration: number;
  staffId: string;
  staffName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24h)
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes: string;
  status: BookingStatus;
  lookupKey: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface BookingLookup {
  referenceCode: string;
  serviceName: string;
  servicePrice: number;
  servicePriceSuffix: string;
  serviceDuration: number;
  staffName: string;
  date: string;
  time: string;
  status: BookingStatus;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface SlotDoc {
  id: string;
  date: string;
  time: string;
  staffId: string;
  bookingRef: string;
  createdAt?: Timestamp | Date;
}

export type DayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface DaySchedule {
  open: string; // HH:MM
  close: string; // HH:MM
  closed: boolean;
}

export interface BusinessSettings {
  studioName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  instagram: string;
  website: string;
  slotIntervalMinutes: number;
  minNoticeHours: number;
  promoCardEnabled: boolean;
  promoBadge: string;
  promoTitle: string;
  promoSubtitle: string;
  blockedDates: string[]; // YYYY-MM-DD[]
  hours: Record<DayKey, DaySchedule>;
  updatedAt?: Timestamp | Date;
}

export interface Subscriber {
  id: string;
  email: string;
  createdAt?: Timestamp | Date;
}
