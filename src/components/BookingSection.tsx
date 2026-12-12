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
    <section id="booking" className="bg-[#F5F5F6] py-20 sm:py-28 border-t border-[#E4E4E7]">
      <div className="max-w-[1160px] mx-auto px-5 sm:px-8">
        {/* Section Header & Mode Toggle */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-[#525252]">
              Reservations
            </p>
            <h2 className="font-display font-bold uppercase text-[#111111] tracking-[-0.02em] text-3xl sm:text-5xl mt-2">
              BOOK AN APPOINTMENT
            </h2>
            <p className="text-base text-[#525252] mt-2.5">
              Live studio availability · Appointments require at least{' '}
              <span className="tabular-nums font-medium text-[#111111]">
                {settings.minNoticeHours}
              </span>{' '}
              hours notice.
            </p>
          </div>

          <div className="inline-flex border border-[#E4E4E7] bg-white self-start shrink-0">
            <button
              type="button"
              onClick={() => setMode('book')}
              className={`px-5 py-3 text-sm font-medium uppercase tracking-[0.14em] transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'book'
                  ? 'bg-[#111111] text-white'
                  : 'text-[#525252] hover:text-[#111111]'
              }`}
            >
              New Booking
            </button>
            <button
              type="button"
              onClick={() => setMode('lookup')}
              className={`px-5 py-3 text-sm font-medium uppercase tracking-[0.14em] transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'lookup'
                  ? 'bg-[#111111] text-white'
                  : 'text-[#525252] hover:text-[#111111]'
              }`}
            >
              Check My Booking
            </button>
          </div>
        </div>

        {/* Lookup Mode */}
        {mode === 'lookup' ? (
          <div className="bg-white border border-[#E4E4E7] p-6 sm:p-10 max-w-2xl mx-auto">
            <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#111111] mb-2">
              Check Appointment Status
            </h3>
            <p className="text-base text-[#525252] mb-6">
              Enter your booking reference code (for example, LUM-7K3X9) and the email address used
              at booking.
            </p>

            <form onSubmit={handleLookupSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="lookup-ref"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] mb-2"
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
                    className="w-full px-4 py-3.5 border border-[#E4E4E7] bg-[#F5F5F6] text-base font-mono-num text-[#111111] focus:outline-none focus:border-[#111111] focus:bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lookup-email"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] mb-2"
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
                    className="w-full px-4 py-3.5 border border-[#E4E4E7] bg-[#F5F5F6] text-base text-[#111111] focus:outline-none focus:border-[#111111] focus:bg-white"
                  />
                </div>
              </div>

              {lookupError && (
                <div
                  role="alert"
                  className="p-4 bg-red-50 border border-red-200 text-sm text-red-800"
                >
                  {lookupError}
                </div>
              )}

              <button
                type="submit"
                disabled={lookupLoading}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#111111] hover:bg-[#2B1E16] disabled:opacity-50 text-white text-sm font-medium uppercase tracking-[0.16em] transition-colors cursor-pointer"
              >
                {lookupLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" strokeWidth={1.5} />
                )}
                <span>Look Up Booking</span>
              </button>
            </form>

            {lookupResult && (
              <div className="mt-8 pt-6 border-t border-[#E4E4E7]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <span className="font-mono-num text-lg font-bold text-[#111111]">
                    {lookupResult.referenceCode}
                  </span>
                  <span
                    className={`px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] border ${
                      lookupResult.status === 'confirmed'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : lookupResult.status === 'completed'
                        ? 'bg-[#F5F5F6] text-[#111111] border-[#E4E4E7]'
                        : lookupResult.status === 'cancelled'
                        ? 'bg-red-50 text-red-800 border-red-200'
                        : 'bg-[#2B1E16] text-white border-[#2B1E16]'
                    }`}
                  >
                    {lookupResult.status}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-4 text-base">
                  <div>
                    <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                      Service
                    </dt>
                    <dd className="font-medium text-[#111111] mt-1">
                      {lookupResult.serviceName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                      Specialist
                    </dt>
                    <dd className="font-medium text-[#111111] mt-1">
                      {lookupResult.staffName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                      Date
                    </dt>
                    <dd className="font-medium text-[#111111] mt-1">
                      {formatDateDisplay(lookupResult.date)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                      Time
                    </dt>
                    <dd className="font-medium text-[#111111] tabular-nums mt-1">
                      {formatTimeDisplay(lookupResult.time)} ({lookupResult.serviceDuration} min)
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        ) : confirmation ? (
          /* Booking Success Screen */
          <div className="bg-white border border-[#E4E4E7] p-6 sm:p-10 max-w-2xl mx-auto text-center">
            <div className="w-14 h-14 border border-[#111111] text-[#111111] flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="w-7 h-7" strokeWidth={1.5} />
            </div>

            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#525252] mb-1">
              Appointment Request Received
            </p>
            <h3 className="font-display text-3xl sm:text-4xl font-bold uppercase text-[#111111] mb-2">
              WE LOOK FORWARD TO WELCOMING YOU
            </h3>
            <p className="text-base text-[#525252] mb-6">
              Save your booking reference code below. Our studio concierge will confirm your visit
              shortly.
            </p>

            <div className="inline-block bg-[#F5F5F6] border border-[#E4E4E7] px-8 py-4 mb-6">
              <div className="text-xs uppercase tracking-[0.2em] text-[#525252]">
                Booking Reference
              </div>
              <div className="font-mono-num text-2xl sm:text-3xl font-bold text-[#111111] tracking-wider mt-1">
                {confirmation.referenceCode}
              </div>
            </div>

            <div className="bg-[#F5F5F6] border border-[#E4E4E7] p-6 text-left mb-8">
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-base">
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                    Treatment
                  </dt>
                  <dd className="font-semibold text-[#111111] mt-1">
                    {confirmation.service.name} (${confirmation.service.price}
                    {confirmation.service.priceSuffix})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                    Specialist
                  </dt>
                  <dd className="font-semibold text-[#111111] mt-1">
                    {confirmation.staffName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                    Date &amp; Time
                  </dt>
                  <dd className="font-semibold text-[#111111] mt-1">
                    {formatDateDisplay(confirmation.date)} at {formatTimeDisplay(confirmation.time)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                    Guest
                  </dt>
                  <dd className="font-semibold text-[#111111] mt-1">
                    {confirmation.customerName} ({confirmation.customerEmail})
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleDownloadIcs}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#111111] hover:bg-[#2B1E16] text-white text-sm font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer"
              >
                <CalendarPlus className="w-4 h-4" strokeWidth={1.5} />
                <span>Add to Calendar (.ics)</span>
              </button>
              <button
                type="button"
                onClick={resetBookingFlow}
                className="inline-flex items-center gap-2 px-6 py-3.5 border border-[#111111] text-[#111111] hover:bg-[#F5F5F6] text-sm font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer"
              >
                <span>Book Another Appointment</span>
              </button>
            </div>
          </div>
        ) : (
          /* 6-Step Multi-Step Stepper */
          <div className="bg-white border border-[#E4E4E7] overflow-hidden">
            {/* Progress Stepper Bar */}
            <div className="bg-white border-b border-[#E4E4E7] px-4 sm:px-8 py-4">
              <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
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
                        className={`w-full flex items-center gap-2 px-3 py-2.5 border text-left transition-colors ${
                          isCurrent
                            ? 'bg-[#111111] border-[#111111] text-white'
                            : isCompleted
                            ? 'bg-[#F5F5F6] text-[#111111] border-[#E4E4E7] hover:border-[#111111] cursor-pointer'
                            : 'border-transparent text-[#737373] cursor-default'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 text-xs font-semibold inline-flex items-center justify-center shrink-0 tabular-nums ${
                            isCurrent
                              ? 'bg-white text-[#111111]'
                              : isCompleted
                              ? 'bg-[#111111] text-white'
                              : 'bg-[#F5F5F6] text-[#525252]'
                          }`}
                        >
                          {isCompleted ? <Check className="w-3.5 h-3.5" /> : s.id}
                        </span>
                        <span className="text-xs font-medium uppercase tracking-[0.12em] truncate">
                          {s.label}
                        </span>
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
                  <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#111111] mb-1.5">
                    01. Choose Your Treatment
                  </h3>
                  <p className="text-base text-[#525252] mb-7">
                    Select a treatment from our studio menu to view live availability.
                  </p>

                  <div className="space-y-8">
                    {groupedServices.map((group) => (
                      <div key={group.category}>
                        <h4 className="text-sm font-semibold uppercase tracking-[0.16em] text-[#525252] pb-2.5 border-b border-[#E4E4E7] mb-4">
                          {group.category}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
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
                                className={`text-left p-5 border transition-colors flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111] ${
                                  selected
                                    ? 'border-[#111111] bg-[#F5F5F6]'
                                    : 'border-[#E4E4E7] bg-white hover:border-[#111111]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="font-display text-lg font-bold uppercase text-[#111111] truncate">
                                    {svc.name}
                                  </div>
                                  <div className="text-sm text-[#525252] mt-1 flex items-center gap-2">
                                    <span className="tabular-nums shrink-0">{svc.durationMinutes} min</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="truncate">{svc.description}</span>
                                  </div>
                                </div>
                                <div className="font-display text-2xl font-bold text-[#111111] shrink-0 tabular-nums">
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
                    <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#111111] mb-1.5">
                      02. Choose a Date
                    </h3>
                    <p className="text-base text-[#525252] mb-5">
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

                  <div className="lg:col-span-5 bg-[#F5F5F6] border border-[#E4E4E7] p-6">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#525252] mb-3">
                      Selected Service
                    </div>
                    {selectedService && (
                      <div className="flex items-center gap-4 mb-5">
                        <div className="w-16 h-16 overflow-hidden shrink-0 border border-[#E4E4E7] bg-white">
                          <SafeImage
                            src={selectedService.imageUrl}
                            alt={selectedService.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="font-display text-xl font-bold uppercase text-[#111111]">
                            {selectedService.name}
                          </div>
                          <div className="text-sm text-[#525252] tabular-nums mt-0.5">
                            {selectedService.durationMinutes} min · ${selectedService.price}
                            {selectedService.priceSuffix}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="pt-4 border-t border-[#E4E4E7]">
                      <div className="text-xs uppercase tracking-[0.16em] text-[#525252] mb-1">
                        Chosen Date
                      </div>
                      <div className="font-semibold text-lg text-[#111111]">
                        {selectedDate ? formatDateDisplay(selectedDate) : 'Select a date'}
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="inline-flex items-center gap-1.5 px-5 py-3 border border-[#E4E4E7] bg-white text-sm font-medium uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] transition-colors cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back</span>
                      </button>
                      <button
                        type="button"
                        disabled={!selectedDate || isDateDisabled(selectedDate, settings)}
                        onClick={() => setStep(3)}
                        className="inline-flex items-center gap-2 px-5 py-3 bg-[#111111] hover:bg-[#2B1E16] disabled:opacity-40 text-white text-sm font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer"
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
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#111111] mb-1.5">
                        03. Choose a Time Slot
                      </h3>
                      <p className="text-base text-[#525252]">
                        Available start times for{' '}
                        <span className="font-medium text-[#111111]">
                          {formatDateDisplay(selectedDate)}
                        </span>{' '}
                        ({selectedService?.durationMinutes} min session).
                      </p>
                    </div>

                    {eligibleStaffForServiceAndDate.length > 0 && (
                      <div className="flex items-center gap-2.5">
                        <label
                          htmlFor="slot-staff-filter"
                          className="text-xs font-medium uppercase tracking-[0.14em] text-[#525252] whitespace-nowrap"
                        >
                          Specialist
                        </label>
                        <select
                          id="slot-staff-filter"
                          value={selectedStaffId}
                          onChange={(e) => setSelectedStaffId(e.target.value)}
                          className="px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm sm:text-base text-[#111111] focus:outline-none focus:border-[#111111]"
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
                    <div className="mb-4 p-4 bg-red-50 border border-red-200 text-sm text-red-800">
                      {slotsError}
                    </div>
                  )}

                  {loadingSlots ? (
                    <div className="py-12 flex items-center justify-center gap-2.5 text-base text-[#525252]">
                      <Loader2 className="w-5 h-5 animate-spin text-[#111111]" />
                      <span>Checking live studio schedule...</span>
                    </div>
                  ) : timeSlots.length === 0 ? (
                    <div className="p-8 bg-[#F5F5F6] border border-[#E4E4E7] text-center text-base text-[#525252]">
                      No appointment times are available for this date. Please choose another day.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                      {timeSlots.map((slot) => {
                        const isSelected = selectedTime === slot.time;
                        return (
                          <button
                            key={slot.time}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => setSelectedTime(slot.time)}
                            className={`px-3 py-3.5 text-base font-medium tabular-nums border transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111] ${
                              isSelected
                                ? 'bg-[#111111] border-[#111111] text-white'
                                : !slot.available
                                ? 'bg-[#F5F5F6] border-[#E4E4E7] text-[#A1A1AA] line-through cursor-not-allowed'
                                : 'bg-white border-[#E4E4E7] text-[#111111] hover:border-[#111111] cursor-pointer'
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
                      className="inline-flex items-center gap-1.5 px-5 py-3 border border-[#E4E4E7] text-sm font-medium uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Change Date</span>
                    </button>
                    <button
                      type="button"
                      disabled={!selectedTime}
                      onClick={() => setStep(4)}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] hover:bg-[#2B1E16] disabled:opacity-40 text-white text-sm font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer"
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
                  <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#111111] mb-1.5">
                    04. Choose Your Specialist (Optional)
                  </h3>
                  <p className="text-base text-[#525252] mb-6">
                    Select a preferred specialist or choose “No preference” for the first available
                    artist.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <button
                      type="button"
                      onClick={() => setSelectedStaffId('any')}
                      className={`p-5 border text-left transition-colors flex flex-col justify-between cursor-pointer ${
                        selectedStaffId === 'any'
                          ? 'border-[#111111] bg-[#F5F5F6]'
                          : 'border-[#E4E4E7] bg-white hover:border-[#111111]'
                      }`}
                    >
                      <div className="w-12 h-12 bg-[#F5F5F6] border border-[#E4E4E7] flex items-center justify-center text-[#111111] mb-4">
                        <User className="w-5 h-5" strokeWidth={1.5} />
                      </div>
                      <div>
                        <div className="font-display text-lg font-bold uppercase text-[#111111]">
                          No Preference
                        </div>
                        <p className="text-sm text-[#525252] mt-1">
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
                          className={`p-5 border text-left transition-colors flex flex-col justify-between cursor-pointer ${
                            isSelected
                              ? 'border-[#111111] bg-[#F5F5F6]'
                              : 'border-[#E4E4E7] bg-white hover:border-[#111111]'
                          }`}
                        >
                          <div className="w-14 h-14 overflow-hidden border border-[#E4E4E7] mb-4">
                            <SafeImage
                              src={member.photoUrl}
                              alt={member.name}
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                          <div>
                            <div className="font-display text-lg font-bold uppercase text-[#111111]">
                              {member.name}
                            </div>
                            <p className="text-xs uppercase tracking-[0.12em] text-[#525252] mt-1">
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
                      className="inline-flex items-center gap-1.5 px-5 py-3 border border-[#E4E4E7] text-sm font-medium uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(5)}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] hover:bg-[#2B1E16] text-white text-sm font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer"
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
                  <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#111111] mb-1.5">
                    05. Your Contact Details
                  </h3>
                  <p className="text-base text-[#525252] mb-6">
                    We will use these details strictly for appointment confirmation and reminders.
                  </p>

                  <div className="space-y-5">
                    <div>
                      <label
                        htmlFor="booking-name"
                        className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] mb-2"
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
                        className="w-full px-4 py-3.5 border border-[#E4E4E7] bg-[#F5F5F6] text-base text-[#111111] focus:outline-none focus:border-[#111111] focus:bg-white"
                      />
                      {detailsErrors.name && (
                        <p className="text-sm text-red-700 mt-1.5">{detailsErrors.name}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="booking-phone"
                          className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] mb-2"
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
                          className="w-full px-4 py-3.5 border border-[#E4E4E7] bg-[#F5F5F6] text-base text-[#111111] focus:outline-none focus:border-[#111111] focus:bg-white"
                        />
                        {detailsErrors.phone && (
                          <p className="text-sm text-red-700 mt-1.5">{detailsErrors.phone}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="booking-email"
                          className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] mb-2"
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
                          className="w-full px-4 py-3.5 border border-[#E4E4E7] bg-[#F5F5F6] text-base text-[#111111] focus:outline-none focus:border-[#111111] focus:bg-white"
                        />
                        {detailsErrors.email && (
                          <p className="text-sm text-red-700 mt-1.5">{detailsErrors.email}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="booking-notes"
                        className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] mb-2"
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
                        className="w-full px-4 py-3.5 border border-[#E4E4E7] bg-[#F5F5F6] text-base text-[#111111] focus:outline-none focus:border-[#111111] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="inline-flex items-center gap-1.5 px-5 py-3 border border-[#E4E4E7] text-sm font-medium uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canProceedDetails}
                      onClick={() => setStep(6)}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] hover:bg-[#2B1E16] disabled:opacity-40 text-white text-sm font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer"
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
                  <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#111111] mb-1.5">
                    06. Review &amp; Confirm Appointment
                  </h3>
                  <p className="text-base text-[#525252] mb-6">
                    Please verify your appointment details before submitting.
                  </p>

                  <div className="bg-[#F5F5F6] border border-[#E4E4E7] p-6 mb-6">
                    <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4E4E7]">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#525252]">
                          {selectedService.category}
                        </div>
                        <h4 className="font-display text-2xl font-bold uppercase text-[#111111] mt-1">
                          {selectedService.name}
                        </h4>
                        <div className="text-sm text-[#525252] inline-flex items-center gap-1.5 mt-1 tabular-nums">
                          <Clock className="w-4 h-4 text-[#111111]" strokeWidth={1.5} />
                          <span>{selectedService.durationMinutes} minutes</span>
                        </div>
                      </div>
                      <div className="font-display text-3xl font-bold text-[#111111] tabular-nums">
                        ${selectedService.price}
                        {selectedService.priceSuffix}
                      </div>
                    </div>

                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 text-base">
                      <div>
                        <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                          Date
                        </dt>
                        <dd className="font-semibold text-[#111111] mt-0.5">
                          {formatDateDisplay(selectedDate)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                          Time
                        </dt>
                        <dd className="font-semibold text-[#111111] tabular-nums mt-0.5">
                          {formatTimeDisplay(selectedTime)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                          Specialist
                        </dt>
                        <dd className="font-semibold text-[#111111] mt-0.5">
                          {selectedStaffId === 'any'
                            ? 'No preference (First Available)'
                            : team.find((m) => m.id === selectedStaffId)?.name || 'Studio Specialist'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                          Guest
                        </dt>
                        <dd className="font-semibold text-[#111111] mt-0.5">{customerName}</dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                          Phone
                        </dt>
                        <dd className="font-medium text-[#111111] mt-0.5">{customerPhone}</dd>
                      </div>
                      <div>
                        <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                          Email
                        </dt>
                        <dd className="font-medium text-[#111111] mt-0.5">{customerEmail}</dd>
                      </div>
                      {notes.trim() && (
                        <div className="sm:col-span-2">
                          <dt className="text-xs uppercase tracking-[0.14em] text-[#525252]">
                            Notes
                          </dt>
                          <dd className="text-[#111111] mt-0.5">{notes}</dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="mb-5 p-4 bg-red-50 border border-red-200 text-sm text-red-800"
                    >
                      {submitError}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setStep(5)}
                      className="inline-flex items-center gap-1.5 px-5 py-3.5 border border-[#E4E4E7] text-sm font-medium uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Edit Details</span>
                    </button>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleConfirmBooking}
                      className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#111111] hover:bg-[#2B1E16] disabled:opacity-50 text-white text-sm font-medium uppercase tracking-[0.16em] transition-colors cursor-pointer"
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
