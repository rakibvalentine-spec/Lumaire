import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_GALLERY,
  DEFAULT_REVIEWS,
  DEFAULT_SERVICES,
  DEFAULT_SETTINGS,
  DEFAULT_TEAM,
} from '../data/seedData';
import {
  BookingLookup,
  BusinessSettings,
  GalleryItem,
  Review,
  Service,
  SlotDoc,
  TeamMember,
} from '../types/studio';
import { getDayIndex, getRequiredSlotTimes } from './calendarUtils';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  computeBookingLookupKey,
  generateReferenceCode,
  isValidEmail,
  isValidPhone,
  sanitizeString,
  VALIDATION_LIMITS,
} from './validation';

function isOfflineError(error: unknown): boolean {
  if (!error) return false;
  const code = (error as { code?: string })?.code;
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    code === 'unavailable' ||
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore')
  );
}

export async function fetchPublicServices(): Promise<Service[]> {
  const path = 'services';
  try {
    const q = query(
      collection(db, path),
      where('active', '==', true),
      orderBy('order', 'asc')
    );
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_SERVICES;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Service, 'id'>) }));
  } catch (error) {
    if (isOfflineError(error)) return DEFAULT_SERVICES;
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicTeam(): Promise<TeamMember[]> {
  const path = 'team';
  try {
    const q = query(
      collection(db, path),
      where('active', '==', true),
      orderBy('order', 'asc')
    );
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_TEAM;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeamMember, 'id'>) }));
  } catch (error) {
    if (isOfflineError(error)) return DEFAULT_TEAM;
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicGallery(): Promise<GalleryItem[]> {
  const path = 'gallery';
  try {
    const q = query(collection(db, path), orderBy('order', 'asc'));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_GALLERY;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) }));
  } catch (error) {
    if (isOfflineError(error)) return DEFAULT_GALLERY;
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchApprovedReviews(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      where('approved', '==', true),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_REVIEWS;
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (error) {
    if (isOfflineError(error)) return DEFAULT_REVIEWS;
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicSettings(): Promise<BusinessSettings> {
  const path = 'settings/public';
  try {
    const snap = await getDoc(doc(db, 'settings', 'public'));
    if (!snap.exists()) return DEFAULT_SETTINGS;
    return snap.data() as BusinessSettings;
  } catch (error) {
    if (isOfflineError(error)) return DEFAULT_SETTINGS;
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchBookedSlotsForDate(date: string): Promise<SlotDoc[]> {
  const path = 'slots';
  try {
    const q = query(collection(db, path), where('date', '==', date));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SlotDoc, 'id'>) }));
  } catch (error) {
    if (isOfflineError(error)) return [];
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateBookingInput {
  service: Service;
  date: string;
  time: string;
  preferredStaffId: string; // 'any' or member.id
  team: TeamMember[];
  settings: BusinessSettings;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes: string;
}

export interface CreateBookingResult {
  bookingId: string;
  referenceCode: string;
  assignedStaffName: string;
  assignedStaffId: string;
}

export async function createBookingTransaction(
  input: CreateBookingInput
): Promise<CreateBookingResult> {
  const {
    service,
    date,
    time,
    preferredStaffId,
    team,
    settings,
    customerName,
    customerPhone,
    customerEmail,
    notes,
  } = input;

  const cleanName = sanitizeString(customerName, VALIDATION_LIMITS.NAME_MAX);
  const cleanPhone = sanitizeString(customerPhone, VALIDATION_LIMITS.PHONE_MAX);
  const cleanEmail = sanitizeString(customerEmail, VALIDATION_LIMITS.EMAIL_MAX).toLowerCase();
  const cleanNotes = sanitizeString(notes, VALIDATION_LIMITS.NOTES_MAX);

  if (cleanName.length < VALIDATION_LIMITS.NAME_MIN) {
    throw new Error('Please enter your full name.');
  }
  if (!isValidPhone(cleanPhone)) {
    throw new Error('Please enter a valid phone number.');
  }
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  // Enforce minimum notice window
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const appointmentStart = new Date(y, m - 1, d, hh, mm, 0);
  const minNoticeMs = (settings.minNoticeHours ?? 2) * 60 * 60 * 1000;
  if (appointmentStart.getTime() < Date.now() + minNoticeMs) {
    throw new Error(
      `Appointments require at least ${settings.minNoticeHours ?? 2} hours advance notice.`
    );
  }

  const interval = settings.slotIntervalMinutes || 30;
  const requiredTimes = getRequiredSlotTimes(time, service.durationMinutes, interval);
  const dayIndex = getDayIndex(date);

  // Determine candidate staff list in priority order
  let candidates: { id: string; name: string }[] = [];
  if (preferredStaffId !== 'any') {
    const member = team.find((t) => t.id === preferredStaffId);
    if (!member) {
      throw new Error('Selected specialist is unavailable.');
    }
    candidates = [{ id: member.id, name: member.name }];
  } else {
    const eligible = team.filter(
      (t) =>
        t.active &&
        t.workingDays.includes(dayIndex) &&
        (t.serviceIds.length === 0 || t.serviceIds.includes(service.id))
    );
    if (eligible.length > 0) {
      candidates = eligible.map((t) => ({ id: t.id, name: t.name }));
    } else {
      candidates = [{ id: 'studio', name: 'Studio Specialist' }];
    }
  }

  const referenceCode = generateReferenceCode();
  const lookupKey = await computeBookingLookupKey(referenceCode, cleanEmail);
  const bookingId = `bk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  try {
    const result = await runTransaction(db, async (tx) => {
      let chosenStaff: { id: string; name: string } | null = null;
      let chosenSlotIds: string[] = [];

      for (const candidate of candidates) {
        const slotIds = requiredTimes.map(
          (tStr) => `${date}_${tStr.replace(':', '')}_${candidate.id}`
        );
        const snaps = await Promise.all(
          slotIds.map((sid) => tx.get(doc(db, 'slots', sid)))
        );
        if (snaps.every((s) => !s.exists())) {
          chosenStaff = candidate;
          chosenSlotIds = slotIds;
          break;
        }
      }

      if (!chosenStaff) {
        throw new Error(
          'That time slot was just reserved by another guest. Please select another time.'
        );
      }

      const nowTs = serverTimestamp();

      // Reserve each slot interval atomically
      requiredTimes.forEach((tStr, idx) => {
        const sid = chosenSlotIds[idx];
        tx.set(doc(db, 'slots', sid), {
          date,
          time: tStr,
          staffId: chosenStaff!.id,
          bookingRef: referenceCode,
          createdAt: nowTs,
        });
      });

      // Write zero-PII lookup record for safe customer status checks
      tx.set(doc(db, 'booking_lookups', lookupKey), {
        referenceCode,
        serviceName: sanitizeString(service.name, 100),
        servicePrice: Number(service.price),
        servicePriceSuffix: sanitizeString(service.priceSuffix || '', 4),
        serviceDuration: Number(service.durationMinutes),
        staffName: sanitizeString(chosenStaff.name, 80),
        date,
        time,
        status: 'pending',
        createdAt: nowTs,
        updatedAt: nowTs,
      });

      // Write full booking record (admin-only read)
      tx.set(doc(db, 'bookings', bookingId), {
        referenceCode,
        serviceId: service.id,
        serviceName: sanitizeString(service.name, 100),
        servicePrice: Number(service.price),
        servicePriceSuffix: sanitizeString(service.priceSuffix || '', 4),
        serviceDuration: Number(service.durationMinutes),
        staffId: chosenStaff.id,
        staffName: sanitizeString(chosenStaff.name, 80),
        date,
        time,
        customerName: cleanName,
        customerPhone: cleanPhone,
        customerEmail: cleanEmail,
        notes: cleanNotes,
        status: 'pending',
        lookupKey,
        createdAt: nowTs,
        updatedAt: nowTs,
      });

      return {
        bookingId,
        referenceCode,
        assignedStaffId: chosenStaff.id,
        assignedStaffName: chosenStaff.name,
      };
    });

    return result;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('reserved by another guest')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `bookings/${bookingId}`);
  }
}

export async function lookupBookingByCodeAndEmail(
  referenceCode: string,
  email: string
): Promise<BookingLookup | null> {
  const cleanRef = referenceCode.trim().toUpperCase();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanRef || !isValidEmail(cleanEmail)) {
    throw new Error('Please enter both a valid reference code and email address.');
  }
  const lookupKey = await computeBookingLookupKey(cleanRef, cleanEmail);
  const path = `booking_lookups/${lookupKey}`;
  try {
    const snap = await getDoc(doc(db, 'booking_lookups', lookupKey));
    if (!snap.exists()) return null;
    return snap.data() as BookingLookup;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function subscribeNewsletter(email: string): Promise<void> {
  const cleanEmail = sanitizeString(email, VALIDATION_LIMITS.EMAIL_MAX).toLowerCase();
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  const id = `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `subscribers/${id}`;
  try {
    await setDoc(doc(db, 'subscribers', id), {
      email: cleanEmail,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
