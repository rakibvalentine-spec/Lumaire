import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Search,
  User,
} from 'lucide-react';
import {
  BookingLookup,
  BusinessSettings,
  SERVICE_CATEGORIES,
  Service,
  SlotDoc,
  TeamMember,
} from '../types/studio';
import {
  buildIcsContent,
  downloadIcsFile,
  formatDateDisplay,
  formatDateISO,
  formatTimeDisplay,
  generateTimeSlotsForDate,
  getDayIndex,
  isDateDisabled,
} from '../lib/calendarUtils';
import {
  createBookingTransaction,
  fetchBookedSlotsForDate,
  lookupBookingByCodeAndEmail,
} from '../lib/firestorePublic';
import { isValidEmail, isValidPhone } from '../lib/validation';
import { CustomCalendar } from './CustomCalendar';
import { SafeImage } from './BrandMark';

interface BookingSectionProps {
  services: Service[];
  team: TeamMember[];
  settings: BusinessSettings;
  preselectedServiceId: string | null;
  preselectedStaffId: string | null;
}

const STEPS = [
  { id: 1, label: 'Service' },
  { id: 2, label: 'Date' },
  { id: 3, label: 'Time' },
  { id: 4, label: 'Specialist' },
  { id: 5, label: 'Details' },
  { id: 6, label: 'Confirm' },
];

export function BookingSection({
  services,
  team,
  settings,
  preselectedServiceId,
  preselectedStaffId,
}: BookingSectionProps) {
  const [mode, setMode] = useState<'book' | 'lookup'>('book');
  const [step, setStep] = useState<number>(1);

  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [selectedStaffId, setSelectedStaffId] = useState<string>('any');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [notes, setNotes] = useState('');

  const [bookedSlots, setBookedSlots] = useState<SlotDoc[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    referenceCode: string;
    service: Service;
    date: string;
    time: string;
    staffName: string;
    customerName: string;
    customerEmail: string;
  } | null>(null);

  // Safe booking lookup state
  const [lookupRef, setLookupRef] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<BookingLookup | null>(null);

  // Handle preselection from service/team cards
  useEffect(() => {
    if (preselectedServiceId) {
      setMode('book');
      setConfirmation(null);
      setSelectedServiceId(preselectedServiceId);
      setSelectedTime('');
      setStep(2);
    }
  }, [preselectedServiceId]);

  useEffect(() => {
    if (preselectedStaffId) {
      setMode('book');
      setConfirmation(null);
      setSelectedStaffId(preselectedStaffId);
      setSelectedTime('');
    }
  }, [preselectedStaffId]);

  // Default to the first available non-disabled date when reaching Step 2
  useEffect(() => {
    if (!selectedDate) {
      const d = new Date();
      for (let i = 0; i < 30; i++) {
        const candidate = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
        const iso = formatDateISO(candidate);
        if (!isDateDisabled(iso, settings)) {
          setSelectedDate(iso);
          break;
        }
      }
    }
  }, [selectedDate, settings]);

  // Load booked slots whenever selectedDate changes
  useEffect(() => {
    if (!selectedDate) return;
    let cancelled = false;
    setLoadingSlots(true);
    setSlotsError(null);
    fetchBookedSlotsForDate(selectedDate)
      .then((slots) => {
        if (!cancelled) setBookedSlots(slots);
      })
      .catch(() => {
        if (!cancelled) setSlotsError('Could not refresh live availability. Please retry.');
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || null,
    [services, selectedServiceId]
  );

  const groupedServices = useMemo(() => {
    return SERVICE_CATEGORIES.map((category) => ({
      category,
      items: services.filter((s) => s.category === category),
    })).filter((g) => g.items.length > 0);
  }, [services]);

  const eligibleStaffForServiceAndDate = useMemo(() => {
    if (!selectedService || !selectedDate) return [];
    const dayIndex = getDayIndex(selectedDate);
    return team.filter(
      (m) =>
        m.active &&
        m.workingDays.includes(dayIndex) &&
        (m.serviceIds.length === 0 || m.serviceIds.includes(selectedService.id))
    );
  }, [team, selectedService, selectedDate]);

  const timeSlots = useMemo(() => {
    if (!selectedService || !selectedDate) return [];
    return generateTimeSlotsForDate({
      dateStr: selectedDate,
      serviceId: selectedService.id,
      serviceDuration: selectedService.durationMinutes,
      selectedStaffId,
      settings,
      team,
      bookedSlots,
    });
  }, [selectedService, selectedDate, selectedStaffId, settings, team, bookedSlots]);

  // Re-validate selectedTime if staff selection changes
  useEffect(() => {
    if (selectedTime && timeSlots.length > 0) {
      const stillFree = timeSlots.find((t) => t.time === selectedTime && t.available);
      if (!stillFree) {
        setSelectedTime('');
      }
    }
  }, [selectedStaffId, timeSlots, selectedTime]);

  const detailsErrors = useMemo(() => {
    const errs: { name?: string; phone?: string; email?: string } = {};
    if (customerName.trim().length > 0 && customerName.trim().length < 2) {
      errs.name = 'Please enter at least 2 characters.';
    }
    if (customerPhone.trim().length > 0 && !isValidPhone(customerPhone)) {
      errs.phone = 'Enter a valid phone number (min 7 digits).';
    }
    if (customerEmail.trim().length > 0 && !isValidEmail(customerEmail)) {
      errs.email = 'Enter a valid email address.';
    }
    return errs;
  }, [customerName, customerPhone, customerEmail]);

  const canProceedDetails =
    customerName.trim().length >= 2 &&
    isValidPhone(customerPhone) &&
    isValidEmail(customerEmail);

  const handleConfirmBooking = async () => {
    if (!selectedService || !selectedDate || !selectedTime || !canProceedDetails) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await createBookingTransaction({
        service: selectedService,
        date: selectedDate,
        time: selectedTime,
        preferredStaffId: selectedStaffId,
        team,
        settings,
        customerName,
        customerPhone,
        customerEmail,
        notes,
      });

      setConfirmation({
        referenceCode: res.referenceCode,
        service: selectedService,
        date: selectedDate,
        time: selectedTime,
        staffName: res.assignedStaffName,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim().toLowerCase(),
      });

      // Refresh booked slots in background
      fetchBookedSlotsForDate(selectedDate).then(setBookedSlots).catch(() => {});
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to complete booking right now. Please try again.';
      setSubmitError(msg);
      fetchBookedSlotsForDate(selectedDate).then(setBookedSlots).catch(() => {});
    } finally {
      setSubmitting(false);
    }
  };

  const resetBookingFlow = () => {
    setConfirmation(null);
    setStep(1);
    setSelectedServiceId('');
    setSelectedTime('');
    setSelectedStaffId('any');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setNotes('');
    setSubmitError(null);
  };

  const handleDownloadIcs = () => {
    if (!confirmation) return;
    const ics = buildIcsContent({
      referenceCode: confirmation.referenceCode,
      serviceName: confirmation.service.name,
      staffName: confirmation.staffName,
      date: confirmation.date,
      time: confirmation.time,
      durationMinutes: confirmation.service.durationMinutes,
      address: settings.address,
      studioName: settings.studioName,
    });
    downloadIcsFile(`${confirmation.referenceCode}.ics`, ics);
  };

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupLoading(true);
    setLookupError(null);
    setLookupResult(null);
    try {
      const res = await lookupBookingByCodeAndEmail(lookupRef, lookupEmail);
      if (!res) {
        setLookupError(
          'No appointment matched that reference code and email address. Please verify both fields.'
        );
      } else {
        setLookupResult(res);
      }
    } catch (err) {
      setLookupError(
        err instanceof Error ? err.message : 'Unable to check booking right now.'
      );
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <section id="booking" className="px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="max-w-[1160px] mx-auto">
        {/* Section Heading & Mode Toggle */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[48px] font-semibold leading-[1.1] text-[#141414]">
              Online Appointment Booking
            </h2>
            <p className="text-base text-[#6B6B6B] mt-2">
              Reserve your visit in minutes with live studio availability. Appointments require{' '}
              {settings.minNoticeHours} hours notice.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-full bg-white border border-[#E3B77A]/70 shadow-sm shrink-0 self-start">
            <button
              type="button"
              onClick={() => setMode('book')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'book'
                  ? 'bg-[#B8610F] text-white'
                  : 'text-[#4A2508] hover:bg-[#FFF3EA]'
              }`}
            >
              New Appointment
            </button>
            <button
              type="button"
              onClick={() => setMode('lookup')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'lookup'
                  ? 'bg-[#B8610F] text-white'
                  : 'text-[#4A2508] hover:bg-[#FFF3EA]'
              }`}
            >
              Check My Booking
            </button>
          </div>
        </div>

        {/* Lookup Mode */}
        {mode === 'lookup' ? (
          <div className="bg-white rounded-[24px] border border-[#E3B77A]/80 p-6 sm:p-10 shadow-luxury max-w-2xl mx-auto">
            <h3 className="font-display text-2xl font-semibold text-[#141414] mb-2">
              Check Appointment Status
            </h3>
            <p className="text-sm text-[#6B6B6B] mb-6">
              Enter your booking reference code (for example, LUM-7K3X9) and the email address used
              at booking.
            </p>

            <form onSubmit={handleLookupSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="lookup-ref"
                    className="block text-xs font-semibold text-[#4A2508] mb-1.5"
                  >
                    Reference Code
                  </label>
                  <input
                    id="lookup-ref"
                    type="text"
                    required
                    value={lookupRef}
                    onChange={(e) => setLookupRef(e.target.value.toUpperCase())}
                    placeholder="LUM-7K3X9"
                    className="w-full px-4 py-3 rounded-xl border border-[#E3B77A]/80 bg-[#F7F6F4] text-sm font-mono-num text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#B8610F] focus:bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lookup-email"
                    className="block text-xs font-semibold text-[#4A2508] mb-1.5"
                  >
                    Booking Email
                  </label>
                  <input
                    id="lookup-email"
                    type="email"
                    required
                    value={lookupEmail}
                    onChange={(e) => setLookupEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-xl border border-[#E3B77A]/80 bg-[#F7F6F4] text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#B8610F] focus:bg-white"
                  />
                </div>
              </div>

              {lookupError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700"
                >
                  {lookupError}
                </div>
              )}

              <button
                type="submit"
                disabled={lookupLoading}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] disabled:opacity-60 text-white text-sm font-medium transition-colors"
              >
                {lookupLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>Look Up Booking</span>
              </button>
            </form>

            {lookupResult && (
              <div className="mt-6 pt-6 border-t border-[#E3B77A]/40">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <span className="font-mono-num text-base font-semibold text-[#4A2508]">
                    {lookupResult.referenceCode}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                      lookupResult.status === 'confirmed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : lookupResult.status === 'completed'
                        ? 'bg-amber-100 text-[#4A2508]'
                        : lookupResult.status === 'cancelled'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-[#FFF3EA] text-[#B8610F] border border-[#E3B77A]'
                    }`}
                  >
                    {lookupResult.status}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-[#6B6B6B]">Service</dt>
                    <dd className="font-medium text-[#141414]">{lookupResult.serviceName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#6B6B6B]">Specialist</dt>
                    <dd className="font-medium text-[#141414]">{lookupResult.staffName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#6B6B6B]">Date</dt>
                    <dd className="font-medium text-[#141414]">
                      {formatDateDisplay(lookupResult.date)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#6B6B6B]">Time</dt>
                    <dd className="font-medium text-[#141414] tabular-nums">
                      {formatTimeDisplay(lookupResult.time)} ({lookupResult.serviceDuration} min)
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        ) : confirmation ? (
          /* Booking Success Screen */
          <div className="bg-white rounded-[24px] border border-[#E3B77A] p-6 sm:p-10 shadow-luxury max-w-2xl mx-auto text-center">
            <div className="w-16 h-16 rounded-full bg-[#FFF3EA] border border-[#E3B77A] text-[#B8610F] flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="w-8 h-8" strokeWidth={1.75} />
            </div>

            <p className="text-xs font-semibold uppercase tracking-widest text-[#B8610F] mb-1">
              Appointment Request Received
            </p>
            <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#141414] mb-2">
              We Look Forward to Welcoming You
            </h3>
            <p className="text-sm text-[#6B6B6B] mb-6">
              Save your booking reference code below. Our concierge team will confirm your visit
              shortly.
            </p>

            <div className="inline-block bg-[#FFF3EA] border border-[#E3B77A] rounded-2xl px-6 py-3 mb-6">
              <div className="text-[11px] uppercase tracking-wider text-[#6B6B6B]">
                Booking Reference
              </div>
              <div className="font-mono-num text-2xl font-bold text-[#4A2508] tracking-wide">
                {confirmation.referenceCode}
              </div>
            </div>

            <div className="bg-[#F7F6F4] rounded-2xl border border-[#E3B77A]/50 p-5 text-left mb-7">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-[#6B6B6B]">Treatment</dt>
                  <dd className="font-semibold text-[#141414]">
                    {confirmation.service.name} (${confirmation.service.price}
                    {confirmation.service.priceSuffix})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B6B6B]">Specialist</dt>
                  <dd className="font-semibold text-[#141414]">{confirmation.staffName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B6B6B]">Date &amp; Time</dt>
                  <dd className="font-semibold text-[#141414]">
                    {formatDateDisplay(confirmation.date)} at {formatTimeDisplay(confirmation.time)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#6B6B6B]">Guest</dt>
                  <dd className="font-semibold text-[#141414]">
                    {confirmation.customerName} ({confirmation.customerEmail})
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] text-white text-sm font-medium transition-colors"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Add to calendar (.ics)</span>
              </button>
              <button
                type="button"
                onClick={resetBookingFlow}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#B8610F] text-[#B8610F] hover:bg-[#FFF3EA] text-sm font-medium transition-colors"
              >
                <span>Book Another Appointment</span>
              </button>
            </div>
          </div>
        ) : (
          /* 6-Step Multi-Step Stepper */
          <div className="bg-white rounded-[24px] border border-[#E3B77A]/80 shadow-luxury overflow-hidden">
            {/* Progress Stepper Bar */}
            <div className="bg-[#F7F6F4] border-b border-[#E3B77A]/40 px-4 sm:px-8 py-4">
              <ol className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {STEPS.map((s) => {
                  const isCurrent = step === s.id;
                  const isCompleted = step > s.id;
                  const canJump = s.id < step;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        disabled={!canJump}
                        onClick={() => canJump && setStep(s.id)}
                        className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-left transition-colors ${
                          isCurrent
                            ? 'bg-[#B8610F] text-white'
                            : isCompleted
                            ? 'bg-white text-[#4A2508] border border-[#E3B77A]/70 hover:bg-[#FFF3EA]'
                            : 'text-[#6B6B6B] opacity-70 cursor-default'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-full text-xs font-semibold inline-flex items-center justify-center shrink-0 tabular-nums ${
                            isCurrent
                              ? 'bg-white text-[#B8610F]'
                              : isCompleted
                              ? 'bg-[#FFF3EA] text-[#B8610F]'
                              : 'bg-neutral-200 text-[#6B6B6B]'
                          }`}
                        >
                          {isCompleted ? <Check className="w-3.5 h-3.5" /> : s.id}
                        </span>
                        <span className="text-xs font-medium truncate">{s.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Step Body */}
            <div className="p-5 sm:p-8 lg:p-10">
              {/* STEP 1: Choose Service */}
              {step === 1 && (
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#141414] mb-1">
                    1. Choose Your Treatment
                  </h3>
                  <p className="text-sm text-[#6B6B6B] mb-6">
                    Select a service from our curated studio menu.
                  </p>

                  <div className="space-y-6">
                    {groupedServices.map((group) => (
                      <div key={group.category}>
                        <h4 className="font-display text-lg font-semibold text-[#4A2508] mb-3">
                          {group.category}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {group.items.map((svc) => {
                            const selected = selectedServiceId === svc.id;
                            return (
                              <button
                                key={svc.id}
                                type="button"
                                onClick={() => {
                                  setSelectedServiceId(svc.id);
                                  setSelectedTime('');
                                  setStep(2);
                                }}
                                className={`text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8610F] ${
                                  selected
                                    ? 'border-[#B8610F] bg-[#FFF3EA]'
                                    : 'border-[#E3B77A]/60 bg-white hover:border-[#B8610F] hover:bg-[#FFF3EA]/40'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="font-semibold text-sm sm:text-base text-[#141414] truncate">
                                    {svc.name}
                                  </div>
                                  <div className="text-xs text-[#6B6B6B] mt-0.5 flex items-center gap-2">
                                    <span>{svc.durationMinutes} min</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="truncate">{svc.description}</span>
                                  </div>
                                </div>
                                <div className="font-display text-xl font-bold text-[#B8610F] shrink-0 tabular-nums">
                                  ${svc.price}
                                  {svc.priceSuffix}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 2: Choose Date */}
              {step === 2 && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-7">
                    <h3 className="font-display text-2xl font-semibold text-[#141414] mb-1">
                      2. Choose a Date
                    </h3>
                    <p className="text-sm text-[#6B6B6B] mb-5">
                      Past dates, closed studio days, and blocked holidays are disabled.
                    </p>
                    <CustomCalendar
                      selectedDate={selectedDate}
                      onSelectDate={(d) => {
                        setSelectedDate(d);
                        setSelectedTime('');
                      }}
                      settings={settings}
                    />
                  </div>

                  <div className="lg:col-span-5 bg-[#FFF3EA]/70 rounded-2xl border border-[#E3B77A]/60 p-5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#B8610F] mb-2">
                      Selected Service
                    </div>
                    {selectedService && (
                      <div className="flex items-center gap-3.5 mb-5">
                        <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-[#E3B77A]/50">
                          <SafeImage
                            src={selectedService.imageUrl}
                            alt={selectedService.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="font-display text-lg font-semibold text-[#141414]">
                            {selectedService.name}
                          </div>
                          <div className="text-xs text-[#6B6B6B] tabular-nums">
                            {selectedService.durationMinutes} min · ${selectedService.price}
                            {selectedService.priceSuffix}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="pt-4 border-t border-[#E3B77A]/40">
                      <div className="text-xs text-[#6B6B6B] mb-1">Chosen Date</div>
                      <div className="font-semibold text-base text-[#141414]">
                        {selectedDate ? formatDateDisplay(selectedDate) : 'Select a date'}
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#E3B77A] text-sm font-medium text-[#4A2508] hover:bg-white transition-colors"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back</span>
                      </button>
                      <button
                        type="button"
                        disabled={!selectedDate || isDateDisabled(selectedDate, settings)}
                        onClick={() => setStep(3)}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] disabled:opacity-50 text-white text-sm font-medium transition-colors"
                      >
                        <span>Choose Time</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Choose Time Slot */}
              {step === 3 && (
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-[#141414] mb-1">
                        3. Choose a Time Slot
                      </h3>
                      <p className="text-sm text-[#6B6B6B]">
                        Available start times for{' '}
                        <span className="font-medium text-[#141414]">
                          {formatDateDisplay(selectedDate)}
                        </span>{' '}
                        ({selectedService?.durationMinutes} min session).
                      </p>
                    </div>

                    {/* Optional quick specialist filter right above slots */}
                    {eligibleStaffForServiceAndDate.length > 0 && (
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor="slot-staff-filter"
                          className="text-xs text-[#6B6B6B] whitespace-nowrap"
                        >
                          Specialist:
                        </label>
                        <select
                          id="slot-staff-filter"
                          value={selectedStaffId}
                          onChange={(e) => setSelectedStaffId(e.target.value)}
                          className="px-3 py-2 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-xs sm:text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#B8610F]"
                        >
                          <option value="any">No preference</option>
                          {eligibleStaffForServiceAndDate.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {slotsError && (
                    <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                      {slotsError}
                    </div>
                  )}

                  {loadingSlots ? (
                    <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#6B6B6B]">
                      <Loader2 className="w-5 h-5 animate-spin text-[#B8610F]" />
                      <span>Checking live studio schedule...</span>
                    </div>
                  ) : timeSlots.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-[#F7F6F4] text-center text-sm text-[#6B6B6B]">
                      No appointment times are available for this date. Please choose another day.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                      {timeSlots.map((slot) => {
                        const isSelected = selectedTime === slot.time;
                        return (
                          <button
                            key={slot.time}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => setSelectedTime(slot.time)}
                            className={`px-3 py-3 rounded-full text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8610F] ${
                              isSelected
                                ? 'bg-[#B8610F] text-white shadow-sm'
                                : !slot.available
                                ? 'bg-neutral-100 text-neutral-400 line-through cursor-not-allowed'
                                : 'bg-[#FFF3EA]/70 border border-[#E3B77A] text-[#4A2508] hover:bg-[#B8610F] hover:text-white'
                            }`}
                          >
                            {slot.label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#E3B77A] text-sm font-medium text-[#4A2508] hover:bg-[#FFF3EA] transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Change Date</span>
                    </button>
                    <button
                      type="button"
                      disabled={!selectedTime}
                      onClick={() => setStep(4)}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] disabled:opacity-50 text-white text-sm font-medium transition-colors"
                    >
                      <span>Choose Specialist</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4: Choose Team Member */}
              {step === 4 && (
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#141414] mb-1">
                    4. Choose Your Specialist (Optional)
                  </h3>
                  <p className="text-sm text-[#6B6B6B] mb-6">
                    Select a preferred specialist or choose “No preference” for the first available
                    artist.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <button
                      type="button"
                      onClick={() => setSelectedStaffId('any')}
                      className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                        selectedStaffId === 'any'
                          ? 'border-[#B8610F] bg-[#FFF3EA]'
                          : 'border-[#E3B77A]/60 bg-white hover:border-[#B8610F]'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-[#F7F6F4] border border-[#E3B77A]/60 flex items-center justify-center text-[#B8610F] mb-3">
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-display text-lg font-semibold text-[#141414]">
                          No Preference
                        </div>
                        <p className="text-xs text-[#6B6B6B] mt-1">
                          Assign any available specialist for your treatment.
                        </p>
                      </div>
                    </button>

                    {eligibleStaffForServiceAndDate.map((member) => {
                      const isSelected = selectedStaffId === member.id;
                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => setSelectedStaffId(member.id)}
                          className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                            isSelected
                              ? 'border-[#B8610F] bg-[#FFF3EA]'
                              : 'border-[#E3B77A]/60 bg-white hover:border-[#B8610F]'
                          }`}
                        >
                          <div className="w-12 h-12 rounded-full overflow-hidden border border-[#E3B77A] mb-3">
                            <SafeImage
                              src={member.photoUrl}
                              alt={member.name}
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                          <div>
                            <div className="font-display text-lg font-semibold text-[#141414]">
                              {member.name}
                            </div>
                            <p className="text-xs text-[#B8610F] font-medium mt-0.5">
                              {member.role}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#E3B77A] text-sm font-medium text-[#4A2508] hover:bg-[#FFF3EA] transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(5)}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] text-white text-sm font-medium transition-colors"
                    >
                      <span>Your Details</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 5: Customer Details */}
              {step === 5 && (
                <div className="max-w-2xl">
                  <h3 className="font-display text-2xl font-semibold text-[#141414] mb-1">
                    5. Your Contact Details
                  </h3>
                  <p className="text-sm text-[#6B6B6B] mb-6">
                    We will use these details strictly for appointment confirmation and reminders.
                  </p>

                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="booking-name"
                        className="block text-xs font-semibold text-[#4A2508] mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="booking-name"
                        type="text"
                        required
                        maxLength={100}
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Maya Lin"
                        className="w-full px-4 py-3 rounded-xl border border-[#E3B77A]/80 bg-[#F7F6F4] text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#B8610F] focus:bg-white"
                      />
                      {detailsErrors.name && (
                        <p className="text-xs text-red-600 mt-1">{detailsErrors.name}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="booking-phone"
                          className="block text-xs font-semibold text-[#4A2508] mb-1.5"
                        >
                          Phone Number *
                        </label>
                        <input
                          id="booking-phone"
                          type="tel"
                          required
                          maxLength={30}
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="+1 (323) 555-0192"
                          className="w-full px-4 py-3 rounded-xl border border-[#E3B77A]/80 bg-[#F7F6F4] text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#B8610F] focus:bg-white"
                        />
                        {detailsErrors.phone && (
                          <p className="text-xs text-red-600 mt-1">{detailsErrors.phone}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="booking-email"
                          className="block text-xs font-semibold text-[#4A2508] mb-1.5"
                        >
                          Email Address *
                        </label>
                        <input
                          id="booking-email"
                          type="email"
                          required
                          maxLength={120}
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                          placeholder="maya@example.com"
                          className="w-full px-4 py-3 rounded-xl border border-[#E3B77A]/80 bg-[#F7F6F4] text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#B8610F] focus:bg-white"
                        />
                        {detailsErrors.email && (
                          <p className="text-xs text-red-600 mt-1">{detailsErrors.email}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="booking-notes"
                        className="block text-xs font-semibold text-[#4A2508] mb-1.5"
                      >
                        Special Notes or Skin Sensitivities (Optional)
                      </label>
                      <textarea
                        id="booking-notes"
                        rows={3}
                        maxLength={500}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Allergies, preferred pressure, or hair inspiration notes..."
                        className="w-full px-4 py-3 rounded-xl border border-[#E3B77A]/80 bg-[#F7F6F4] text-sm text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#B8610F] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#E3B77A] text-sm font-medium text-[#4A2508] hover:bg-[#FFF3EA] transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canProceedDetails}
                      onClick={() => setStep(6)}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] disabled:opacity-50 text-white text-sm font-medium transition-colors"
                    >
                      <span>Review Booking</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 6: Review & Confirm */}
              {step === 6 && selectedService && (
                <div className="max-w-2xl">
                  <h3 className="font-display text-2xl font-semibold text-[#141414] mb-1">
                    6. Review &amp; Confirm Appointment
                  </h3>
                  <p className="text-sm text-[#6B6B6B] mb-6">
                    Please verify your appointment details before submitting.
                  </p>

                  <div className="bg-[#F7F6F4] rounded-2xl border border-[#E3B77A]/70 p-6 mb-6">
                    <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E3B77A]/35">
                      <div>
                        <div className="text-xs font-medium text-[#B8610F]">
                          {selectedService.category}
                        </div>
                        <h4 className="font-display text-2xl font-semibold text-[#141414]">
                          {selectedService.name}
                        </h4>
                        <div className="text-xs text-[#6B6B6B] inline-flex items-center gap-1 mt-1">
                          <Clock className="w-3.5 h-3.5 text-[#B8610F]" />
                          <span>{selectedService.durationMinutes} minutes</span>
                        </div>
                      </div>
                      <div className="font-display text-3xl font-bold text-[#B8610F] tabular-nums">
                        ${selectedService.price}
                        {selectedService.priceSuffix}
                      </div>
                    </div>

                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 text-sm">
                      <div>
                        <dt className="text-xs text-[#6B6B6B]">Date</dt>
                        <dd className="font-semibold text-[#141414]">
                          {formatDateDisplay(selectedDate)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#6B6B6B]">Time</dt>
                        <dd className="font-semibold text-[#141414] tabular-nums">
                          {formatTimeDisplay(selectedTime)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#6B6B6B]">Specialist</dt>
                        <dd className="font-semibold text-[#141414]">
                          {selectedStaffId === 'any'
                            ? 'No preference (First Available)'
                            : team.find((m) => m.id === selectedStaffId)?.name || 'Studio Specialist'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#6B6B6B]">Guest</dt>
                        <dd className="font-semibold text-[#141414]">{customerName}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#6B6B6B]">Phone</dt>
                        <dd className="font-medium text-[#141414]">{customerPhone}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#6B6B6B]">Email</dt>
                        <dd className="font-medium text-[#141414]">{customerEmail}</dd>
                      </div>
                      {notes.trim() && (
                        <div className="sm:col-span-2">
                          <dt className="text-xs text-[#6B6B6B]">Notes</dt>
                          <dd className="text-[#141414]">{notes}</dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700"
                    >
                      {submitError}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setStep(5)}
                      className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-[#E3B77A] text-sm font-medium text-[#4A2508] hover:bg-[#FFF3EA] transition-colors"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Edit Details</span>
                    </button>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleConfirmBooking}
                      className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] disabled:opacity-60 text-white text-sm sm:text-base font-medium transition-colors shadow-luxury"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Confirming...</span>
                        </>
                      ) : (
                        <>
                          <span>Confirm Appointment</span>
                          <Check className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
