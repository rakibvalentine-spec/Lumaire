import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_GALLERY,
  DEFAULT_REVIEWS,
  DEFAULT_SERVICES,
  DEFAULT_SETTINGS,
  DEFAULT_TEAM,
} from '../../data/seedData';
import { getRequiredSlotTimes } from '../../lib/calendarUtils';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  computeBookingLookupKey,
  generateReferenceCode,
  isValidEmail,
  isValidPhone,
  sanitizeString,
} from '../../lib/validation';
import {
  Booking,
  BookingStatus,
  BusinessSettings,
  GalleryItem,
  Review,
  Service,
  SlotDoc,
  Subscriber,
  TeamMember,
} from '../../types/studio';

// --- Seed Sample Business Data ---
export async function seedBusinessData(): Promise<{ seededCounts: Record<string, number> }> {
  const now = serverTimestamp();
  const batch = writeBatch(db);

  for (const svc of DEFAULT_SERVICES) {
    batch.set(doc(db, 'services', svc.id), {
      name: svc.name,
      category: svc.category,
      price: svc.price,
      priceSuffix: svc.priceSuffix,
      durationMinutes: svc.durationMinutes,
      description: svc.description,
      imageUrl: svc.imageUrl,
      active: svc.active,
      order: svc.order,
      createdAt: now,
      updatedAt: now,
    });
  }

  for (const member of DEFAULT_TEAM) {
    batch.set(doc(db, 'team', member.id), {
      name: member.name,
      role: member.role,
      bio: member.bio,
      photoUrl: member.photoUrl,
      serviceIds: member.serviceIds,
      workingDays: member.workingDays,
      active: member.active,
      order: member.order,
      createdAt: now,
      updatedAt: now,
    });
  }

  for (const item of DEFAULT_GALLERY) {
    batch.set(doc(db, 'gallery', item.id), {
      title: item.title,
      category: item.category,
      imageUrl: item.imageUrl,
      order: item.order,
      createdAt: now,
    });
  }

  for (const rev of DEFAULT_REVIEWS) {
    batch.set(doc(db, 'reviews', rev.id), {
      clientName: rev.clientName,
      rating: rev.rating,
      comment: rev.comment,
      serviceName: rev.serviceName,
      dateLabel: rev.dateLabel,
      approved: rev.approved,
      createdAt: now,
    });
  }

  batch.set(doc(db, 'settings', 'public'), {
    ...DEFAULT_SETTINGS,
    updatedAt: now,
  });

  try {
    await batch.commit();
    return {
      seededCounts: {
        services: DEFAULT_SERVICES.length,
        team: DEFAULT_TEAM.length,
        gallery: DEFAULT_GALLERY.length,
        reviews: DEFAULT_REVIEWS.length,
        settings: 1,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_batch');
  }
}

// --- Admin Bookings ---
export async function adminFetchBookings(): Promise<Booking[]> {
  try {
    const snap = await getDocs(query(collection(db, 'bookings'), orderBy('date', 'desc')));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function adminUpdateBookingStatus(
  booking: Booking,
  newStatus: BookingStatus,
  settings: BusinessSettings
): Promise<void> {
  try {
    await runTransaction(db, async (tx) => {
      const now = serverTimestamp();
      const bRef = doc(db, 'bookings', booking.id);
      tx.update(bRef, { status: newStatus, updatedAt: now });

      if (booking.lookupKey) {
        const lRef = doc(db, 'booking_lookups', booking.lookupKey);
        const lSnap = await tx.get(lRef);
        if (lSnap.exists()) {
          tx.update(lRef, { status: newStatus, updatedAt: now });
        }
      }

      // Release slot locks when cancelled
      if (newStatus === 'cancelled') {
        const interval = settings.slotIntervalMinutes || 30;
        const times = getRequiredSlotTimes(booking.time, booking.serviceDuration, interval);
        for (const t of times) {
          const slotId = `${booking.date}_${t.replace(':', '')}_${booking.staffId}`;
          tx.delete(doc(db, 'slots', slotId));
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
}

export async function adminRescheduleBooking(params: {
  booking: Booking;
  newDate: string;
  newTime: string;
  settings: BusinessSettings;
}): Promise<void> {
  const { booking, newDate, newTime, settings } = params;
  const interval = settings.slotIntervalMinutes || 30;
  const oldTimes = getRequiredSlotTimes(booking.time, booking.serviceDuration, interval);
  const newTimes = getRequiredSlotTimes(newTime, booking.serviceDuration, interval);

  const oldSlotIds = oldTimes.map(
    (t) => `${booking.date}_${t.replace(':', '')}_${booking.staffId}`
  );
  const newSlotIds = newTimes.map(
    (t) => `${newDate}_${t.replace(':', '')}_${booking.staffId}`
  );

  try {
    await runTransaction(db, async (tx) => {
      // Check all new slots that aren't already held by this exact booking
      const oldSet = new Set(oldSlotIds);
      for (const sid of newSlotIds) {
        if (!oldSet.has(sid)) {
          const snap = await tx.get(doc(db, 'slots', sid));
          if (snap.exists()) {
            throw new Error(
              `The ${newTime} slot on ${newDate} is already occupied for ${booking.staffName}.`
            );
          }
        }
      }

      const now = serverTimestamp();

      // Delete old slots
      for (const sid of oldSlotIds) {
        tx.delete(doc(db, 'slots', sid));
      }

      // Create new slots
      newTimes.forEach((t, idx) => {
        tx.set(doc(db, 'slots', newSlotIds[idx]), {
          date: newDate,
          time: t,
          staffId: booking.staffId,
          bookingRef: booking.referenceCode,
          createdAt: now,
        });
      });

      // Update booking & lookup
      tx.update(doc(db, 'bookings', booking.id), {
        date: newDate,
        time: newTime,
        updatedAt: now,
      });

      if (booking.lookupKey) {
        const lRef = doc(db, 'booking_lookups', booking.lookupKey);
        const lSnap = await tx.get(lRef);
        if (lSnap.exists()) {
          tx.update(lRef, {
            date: newDate,
            time: newTime,
            updatedAt: now,
          });
        }
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('already occupied')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
}

export async function adminDeleteBooking(
  booking: Booking,
  settings: BusinessSettings
): Promise<void> {
  try {
    await runTransaction(db, async (tx) => {
      const interval = settings.slotIntervalMinutes || 30;
      const times = getRequiredSlotTimes(booking.time, booking.serviceDuration, interval);
      for (const t of times) {
        const sid = `${booking.date}_${t.replace(':', '')}_${booking.staffId}`;
        tx.delete(doc(db, 'slots', sid));
      }
      if (booking.lookupKey) {
        tx.delete(doc(db, 'booking_lookups', booking.lookupKey));
      }
      tx.delete(doc(db, 'bookings', booking.id));
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `bookings/${booking.id}`);
  }
}

export async function adminCreateManualBooking(params: {
  service: Service;
  staff: TeamMember | null;
  date: string;
  time: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes: string;
  status: BookingStatus;
  settings: BusinessSettings;
}): Promise<string> {
  const {
    service,
    staff,
    date,
    time,
    customerName,
    customerPhone,
    customerEmail,
    notes,
    status,
    settings,
  } = params;

  const cleanName = sanitizeString(customerName, 100);
  const cleanPhone = sanitizeString(customerPhone, 30);
  const cleanEmail = sanitizeString(customerEmail, 120).toLowerCase();
  const cleanNotes = sanitizeString(notes, 500);

  if (cleanName.length < 2) throw new Error('Guest name must be at least 2 characters.');
  if (!isValidPhone(cleanPhone)) throw new Error('Enter a valid phone number.');
  if (!isValidEmail(cleanEmail)) throw new Error('Enter a valid email address.');

  const staffId = staff?.id || 'studio';
  const staffName = staff?.name || 'Studio Specialist';
  const referenceCode = generateReferenceCode();
  const lookupKey = await computeBookingLookupKey(referenceCode, cleanEmail);
  const bookingId = `bk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  const interval = settings.slotIntervalMinutes || 30;
  const requiredTimes = getRequiredSlotTimes(time, service.durationMinutes, interval);

  try {
    await runTransaction(db, async (tx) => {
      const slotIds = requiredTimes.map((t) => `${date}_${t.replace(':', '')}_${staffId}`);
      if (status !== 'cancelled') {
        const snaps = await Promise.all(slotIds.map((sid) => tx.get(doc(db, 'slots', sid))));
        if (snaps.some((s) => s.exists())) {
          throw new Error('Selected time slot overlaps an existing booking for this specialist.');
        }
      }

      const now = serverTimestamp();

      if (status !== 'cancelled') {
        requiredTimes.forEach((t, idx) => {
          tx.set(doc(db, 'slots', slotIds[idx]), {
            date,
            time: t,
            staffId,
            bookingRef: referenceCode,
            createdAt: now,
          });
        });
      }

      tx.set(doc(db, 'booking_lookups', lookupKey), {
        referenceCode,
        serviceName: sanitizeString(service.name, 100),
        servicePrice: Number(service.price),
        servicePriceSuffix: sanitizeString(service.priceSuffix || '', 4),
        serviceDuration: Number(service.durationMinutes),
        staffName: sanitizeString(staffName, 80),
        date,
        time,
        status,
        createdAt: now,
        updatedAt: now,
      });

      tx.set(doc(db, 'bookings', bookingId), {
        referenceCode,
        serviceId: service.id,
        serviceName: sanitizeString(service.name, 100),
        servicePrice: Number(service.price),
        servicePriceSuffix: sanitizeString(service.priceSuffix || '', 4),
        serviceDuration: Number(service.durationMinutes),
        staffId,
        staffName: sanitizeString(staffName, 80),
        date,
        time,
        customerName: cleanName,
        customerPhone: cleanPhone,
        customerEmail: cleanEmail,
        notes: cleanNotes,
        status,
        lookupKey,
        createdAt: now,
        updatedAt: now,
      });
    });

    return referenceCode;
  } catch (error) {
    if (error instanceof Error && error.message.includes('overlaps')) throw error;
    handleFirestoreError(error, OperationType.CREATE, `bookings/${bookingId}`);
  }
}

export async function adminFetchSlotsForDate(date: string): Promise<SlotDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'slots'), where('date', '==', date)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SlotDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'slots');
  }
}

// --- Admin Services ---
export async function adminFetchServices(): Promise<Service[]> {
  try {
    const snap = await getDocs(query(collection(db, 'services'), orderBy('order', 'asc')));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Service, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'services');
  }
}

export async function adminSaveService(
  service: Omit<Service, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<void> {
  const id =
    existingId || `svc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const ref = doc(db, 'services', id);
  try {
    const existing = existingId ? await getDoc(ref) : null;
    const now = serverTimestamp();
    await setDoc(ref, {
      name: sanitizeString(service.name, 100),
      category: service.category,
      price: Number(service.price),
      priceSuffix: sanitizeString(service.priceSuffix || '', 4),
      durationMinutes: Number(service.durationMinutes),
      description: sanitizeString(service.description, 400),
      imageUrl: sanitizeString(service.imageUrl, 600),
      active: Boolean(service.active),
      order: Number(service.order),
      createdAt: existing?.exists() ? existing.data().createdAt : now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `services/${id}`);
  }
}

export async function adminDeleteService(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${id}`);
  }
}

export async function adminReorderServices(orderedServices: Service[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    orderedServices.forEach((svc, idx) => {
      batch.update(doc(db, 'services', svc.id), {
        order: idx + 1,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'services');
  }
}

// --- Admin Team ---
export async function adminFetchTeam(): Promise<TeamMember[]> {
  try {
    const snap = await getDocs(query(collection(db, 'team'), orderBy('order', 'asc')));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeamMember, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'team');
  }
}

export async function adminSaveTeamMember(
  member: Omit<TeamMember, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<void> {
  const id =
    existingId || `staff_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const ref = doc(db, 'team', id);
  try {
    const existing = existingId ? await getDoc(ref) : null;
    const now = serverTimestamp();
    await setDoc(ref, {
      name: sanitizeString(member.name, 80),
      role: sanitizeString(member.role, 80),
      bio: sanitizeString(member.bio, 400),
      photoUrl: sanitizeString(member.photoUrl, 600),
      serviceIds: member.serviceIds.slice(0, 50),
      workingDays: member.workingDays.slice(0, 7),
      active: Boolean(member.active),
      order: Number(member.order),
      createdAt: existing?.exists() ? existing.data().createdAt : now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `team/${id}`);
  }
}

export async function adminDeleteTeamMember(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'team', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `team/${id}`);
  }
}

// --- Admin Gallery ---
export async function adminFetchGallery(): Promise<GalleryItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'gallery'), orderBy('order', 'asc')));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'gallery');
  }
}

export async function adminAddGalleryItem(
  item: Omit<GalleryItem, 'id' | 'createdAt'>
): Promise<void> {
  const id = `gal_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'gallery', id), {
      title: sanitizeString(item.title, 100),
      category: sanitizeString(item.category, 60),
      imageUrl: sanitizeString(item.imageUrl, 600),
      order: Number(item.order),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `gallery/${id}`);
  }
}

export async function adminDeleteGalleryItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gallery', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${id}`);
  }
}

// --- Admin Reviews ---
export async function adminFetchReviews(): Promise<Review[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reviews'), orderBy('createdAt', 'desc')));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function adminAddReview(
  rev: Omit<Review, 'id' | 'createdAt'>
): Promise<void> {
  const id = `rev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      clientName: sanitizeString(rev.clientName, 80),
      rating: Number(rev.rating),
      comment: sanitizeString(rev.comment, 600),
      serviceName: sanitizeString(rev.serviceName, 100),
      dateLabel: sanitizeString(rev.dateLabel, 40),
      approved: Boolean(rev.approved),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
  }
}

export async function adminToggleReviewApproval(id: string, approved: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', id), { approved });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${id}`);
  }
}

export async function adminDeleteReview(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${id}`);
  }
}

// --- Admin Settings ---
export async function adminFetchSettings(): Promise<BusinessSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'public'));
    if (!snap.exists()) return DEFAULT_SETTINGS;
    return snap.data() as BusinessSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/public');
  }
}

export async function adminSaveSettings(settings: BusinessSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'public'), {
      studioName: sanitizeString(settings.studioName, 100),
      tagline: sanitizeString(settings.tagline, 100),
      address: sanitizeString(settings.address, 200),
      phone: sanitizeString(settings.phone, 40),
      email: sanitizeString(settings.email, 120),
      instagram: sanitizeString(settings.instagram, 80),
      website: sanitizeString(settings.website, 120),
      slotIntervalMinutes: Number(settings.slotIntervalMinutes),
      minNoticeHours: Number(settings.minNoticeHours),
      promoCardEnabled: Boolean(settings.promoCardEnabled),
      promoBadge: sanitizeString(settings.promoBadge, 30),
      promoTitle: sanitizeString(settings.promoTitle, 80),
      promoSubtitle: sanitizeString(settings.promoSubtitle, 120),
      blockedDates: settings.blockedDates.slice(0, 365),
      hours: settings.hours,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/public');
  }
}

// --- Admin Subscribers ---
export async function adminFetchSubscribers(): Promise<Subscriber[]> {
  try {
    const snap = await getDocs(query(collection(db, 'subscribers'), orderBy('createdAt', 'desc')));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Subscriber, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subscribers');
  }
}

export async function adminDeleteSubscriber(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'subscribers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `subscribers/${id}`);
  }
}
