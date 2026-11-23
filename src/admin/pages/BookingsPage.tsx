import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { DEFAULT_SERVICES, DEFAULT_SETTINGS, DEFAULT_TEAM } from '../../data/seedData';
import {
  formatDateDisplay,
  formatDateISO,
  formatTimeDisplay,
  generateTimeSlotsForDate,
} from '../../lib/calendarUtils';
import {
  Booking,
  BookingStatus,
  BusinessSettings,
  Service,
  SlotDoc,
  TeamMember,
} from '../../types/studio';
import {
  adminCreateManualBooking,
  adminDeleteBooking,
  adminFetchBookings,
  adminFetchServices,
  adminFetchSettings,
  adminFetchSlotsForDate,
  adminFetchTeam,
  adminRescheduleBooking,
  adminUpdateBookingStatus,
} from '../lib/firestoreAdmin';
import { useToast } from '../ToastContext';

export function BookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [services, setServices] = useState<Service[]>(DEFAULT_SERVICES);
  const [team, setTeam] = useState<TeamMember[]>(DEFAULT_TEAM);
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [serviceFilter, setServiceFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Drawer & Reschedule
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editSlots, setEditSlots] = useState<SlotDoc[]>([]);
  const [checkingEditSlots, setCheckingEditSlots] = useState(false);
  const [savingAction, setSavingAction] = useState(false);

  // Manual Booking Modal
  const [manualOpen, setManualOpen] = useState(false);
  const [mServiceId, setMServiceId] = useState('');
  const [mStaffId, setMStaffId] = useState('');
  const [mDate, setMDate] = useState(formatDateISO(new Date()));
  const [mTime, setMTime] = useState('10:00');
  const [mName, setMName] = useState('');
  const [mPhone, setMPhone] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mNotes, setMNotes] = useState('');
  const [mStatus, setMStatus] = useState<BookingStatus>('confirmed');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [bks, svcs, tm, st] = await Promise.all([
        adminFetchBookings(),
        adminFetchServices(),
        adminFetchTeam(),
        adminFetchSettings(),
      ]);
      setBookings(bks);
      setServices(svcs.length ? svcs : DEFAULT_SERVICES);
      setTeam(tm.length ? tm : DEFAULT_TEAM);
      setSettings(st);
      if (!mServiceId && (svcs.length || DEFAULT_SERVICES.length)) {
        setMServiceId((svcs[0] || DEFAULT_SERVICES[0]).id);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error loading bookings.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  useEffect(() => {
    if (!selectedBooking) return;
    setEditDate(selectedBooking.date);
    setEditTime(selectedBooking.time);
  }, [selectedBooking]);

  useEffect(() => {
    if (!selectedBooking || !editDate) return;
    let cancelled = false;
    setCheckingEditSlots(true);
    adminFetchSlotsForDate(editDate)
      .then((res) => {
        if (!cancelled) setEditSlots(res);
      })
      .finally(() => {
        if (!cancelled) setCheckingEditSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedBooking, editDate]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((bk) => {
      if (statusFilter !== 'all' && bk.status !== statusFilter) return false;
      if (serviceFilter !== 'all' && bk.serviceId !== serviceFilter) return false;
      if (dateFrom && bk.date < dateFrom) return false;
      if (dateTo && bk.date > dateTo) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          bk.referenceCode.toLowerCase().includes(q) ||
          bk.customerName.toLowerCase().includes(q) ||
          bk.customerEmail.toLowerCase().includes(q) ||
          bk.customerPhone.toLowerCase().includes(q) ||
          bk.serviceName.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [bookings, statusFilter, serviceFilter, dateFrom, dateTo, searchQuery]);

  const availableEditTimes = useMemo(() => {
    if (!selectedBooking || !editDate) return [];
    // Filter out slots belonging to the current booking itself
    const filteredSlots = editSlots.filter(
      (s) => s.bookingRef !== selectedBooking.referenceCode
    );
    return generateTimeSlotsForDate({
      dateStr: editDate,
      serviceId: selectedBooking.serviceId,
      serviceDuration: selectedBooking.serviceDuration,
      selectedStaffId: selectedBooking.staffId === 'studio' ? 'any' : selectedBooking.staffId,
      settings: { ...settings, minNoticeHours: 0 }, // admins can reschedule anytime
      team,
      bookedSlots: filteredSlots,
    });
  }, [selectedBooking, editDate, editSlots, settings, team]);

  const handleStatusChange = async (booking: Booking, status: BookingStatus) => {
    setSavingAction(true);
    try {
      await adminUpdateBookingStatus(booking, status, settings);
      showToast(`Booking ${booking.referenceCode} marked as ${status}.`);
      setBookings((prev) => prev.map((b) => (b.id === booking.id ? { ...b, status } : b)));
      if (selectedBooking?.id === booking.id) {
        setSelectedBooking({ ...booking, status });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
    } finally {
      setSavingAction(false);
    }
  };

  const handleReschedule = async () => {
    if (!selectedBooking) return;
    setSavingAction(true);
    try {
      await adminRescheduleBooking({
        booking: selectedBooking,
        newDate: editDate,
        newTime: editTime,
        settings,
      });
      showToast(`Rescheduled ${selectedBooking.referenceCode} to ${editDate} at ${editTime}.`);
      setBookings((prev) =>
        prev.map((b) =>
          b.id === selectedBooking.id ? { ...b, date: editDate, time: editTime } : b
        )
      );
      setSelectedBooking({ ...selectedBooking, date: editDate, time: editTime });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reschedule failed.', 'error');
    } finally {
      setSavingAction(false);
    }
  };

  const handleDelete = async (booking: Booking) => {
    setSavingAction(true);
    try {
      await adminDeleteBooking(booking, settings);
      showToast(`Deleted booking ${booking.referenceCode}.`);
      setBookings((prev) => prev.filter((b) => b.id !== booking.id));
      if (selectedBooking?.id === booking.id) setSelectedBooking(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setSavingAction(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const svc = services.find((s) => s.id === mServiceId);
    if (!svc) {
      showToast('Select a valid service.', 'error');
      return;
    }
    const staff = team.find((m) => m.id === mStaffId) || null;
    setSavingAction(true);
    try {
      const refCode = await adminCreateManualBooking({
        service: svc,
        staff,
        date: mDate,
        time: mTime,
        customerName: mName,
        customerPhone: mPhone,
        customerEmail: mEmail,
        notes: mNotes,
        status: mStatus,
        settings,
      });
      showToast(`Manual booking created (${refCode}).`);
      setManualOpen(false);
      setMName('');
      setMPhone('');
      setMEmail('');
      setMNotes('');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create booking.', 'error');
    } finally {
      setSavingAction(false);
    }
  };

  const exportCsv = () => {
    const headers = [
      'Reference',
      'Status',
      'Date',
      'Time',
      'Service',
      'DurationMin',
      'Price',
      'Specialist',
      'GuestName',
      'Phone',
      'Email',
      'Notes',
    ];
    const rows = filteredBookings.map((b) => [
      b.referenceCode,
      b.status,
      b.date,
      b.time,
      `"${b.serviceName.replace(/"/g, '""')}"`,
      b.serviceDuration,
      `${b.servicePrice}${b.servicePriceSuffix}`,
      `"${b.staffName.replace(/"/g, '""')}"`,
      `"${b.customerName.replace(/"/g, '""')}"`,
      `"${b.customerPhone.replace(/"/g, '""')}"`,
      b.customerEmail,
      `"${(b.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lumiere-bookings-${formatDateISO(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white rounded-[20px] border border-[#E3B77A]/70 p-4 sm:p-5 shadow-luxury space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#6B6B6B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reference, guest, email, phone..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E3B77A]/70 bg-[#F7F6F4] text-sm focus:outline-none focus:ring-2 focus:ring-[#B8610F] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={exportCsv}
              className="px-4 py-2.5 rounded-full border border-[#E3B77A] text-xs sm:text-sm font-medium text-[#4A2508] hover:bg-[#FFF3EA] inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="px-4 py-2.5 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Add Booking</span>
            </button>
          </div>
        </div>

        {/* Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[#E3B77A]/25">
          <div>
            <label className="block text-[11px] font-semibold text-[#6B6B6B] mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | BookingStatus)}
              className="w-full px-3 py-2 rounded-xl border border-[#E3B77A]/70 bg-[#F7F6F4] text-sm"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#6B6B6B] mb-1">Service</label>
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E3B77A]/70 bg-[#F7F6F4] text-sm"
            >
              <option value="all">All Services</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#6B6B6B] mb-1">From Date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E3B77A]/70 bg-[#F7F6F4] text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#6B6B6B] mb-1">To Date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E3B77A]/70 bg-[#F7F6F4] text-sm"
            />
          </div>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-[20px] border border-[#E3B77A]/70 shadow-luxury overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#6B6B6B]">
            <Loader2 className="w-5 h-5 animate-spin text-[#B8610F]" />
            <span>Loading bookings...</span>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#6B6B6B]">
            No bookings match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F7F6F4] border-b border-[#E3B77A]/40 text-xs text-[#6B6B6B]">
                  <th className="py-3 px-4 font-semibold">Ref</th>
                  <th className="py-3 px-4 font-semibold">Guest</th>
                  <th className="py-3 px-4 font-semibold">Treatment</th>
                  <th className="py-3 px-4 font-semibold">Specialist</th>
                  <th className="py-3 px-4 font-semibold">Date &amp; Time</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3B77A]/25">
                {filteredBookings.map((bk) => (
                  <tr
                    key={bk.id}
                    onClick={() => setSelectedBooking(bk)}
                    className="hover:bg-[#FFF3EA]/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono-num text-xs font-semibold text-[#4A2508]">
                      {bk.referenceCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#141414]">{bk.customerName}</div>
                      <div className="text-xs text-[#6B6B6B]">{bk.customerEmail}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-[#141414]">{bk.serviceName}</div>
                      <div className="text-xs text-[#B8610F] tabular-nums">
                        ${bk.servicePrice}
                        {bk.servicePriceSuffix} · {bk.serviceDuration}m
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#6B6B6B]">{bk.staffName}</td>
                    <td className="py-3 px-4 tabular-nums">
                      <div>{formatDateDisplay(bk.date)}</div>
                      <div className="text-xs text-[#6B6B6B]">{formatTimeDisplay(bk.time)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          bk.status === 'confirmed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : bk.status === 'completed'
                            ? 'bg-amber-100 text-[#4A2508]'
                            : bk.status === 'cancelled'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-[#FFF3EA] text-[#B8610F] border border-[#E3B77A]'
                        }`}
                      >
                        {bk.status}
                      </span>
                    </td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(bk)}
                        className="px-3 py-1 rounded-full border border-[#E3B77A] text-xs font-medium text-[#4A2508] hover:bg-[#FFF3EA]"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Slide-Over Drawer */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#141414]/50"
            onClick={() => setSelectedBooking(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 max-w-lg w-full bg-white h-full overflow-y-auto shadow-2xl border-l border-[#E3B77A] p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E3B77A]/35">
                <div>
                  <div className="font-mono-num text-sm font-semibold text-[#B8610F]">
                    {selectedBooking.referenceCode}
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#141414]">
                    {selectedBooking.customerName}
                  </h2>
                  <p className="text-xs text-[#6B6B6B]">
                    {selectedBooking.customerEmail} · {selectedBooking.customerPhone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  className="p-2 rounded-full border border-[#E3B77A]/70 hover:bg-[#FFF3EA]"
                  aria-label="Close booking drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Treatment Info */}
              <div className="bg-[#F7F6F4] rounded-2xl p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#6B6B6B]">Treatment</span>
                  <span className="font-semibold text-[#141414]">{selectedBooking.serviceName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B6B6B]">Specialist</span>
                  <span className="font-medium text-[#141414]">{selectedBooking.staffName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6B6B6B]">Price &amp; Duration</span>
                  <span className="font-medium text-[#B8610F] tabular-nums">
                    ${selectedBooking.servicePrice}
                    {selectedBooking.servicePriceSuffix} ({selectedBooking.serviceDuration}m)
                  </span>
                </div>
                {selectedBooking.notes && (
                  <div className="pt-2 border-t border-[#E3B77A]/25">
                    <div className="text-xs text-[#6B6B6B] mb-0.5">Guest Notes</div>
                    <p className="text-xs text-[#141414]">{selectedBooking.notes}</p>
                  </div>
                )}
              </div>

              {/* Status Actions */}
              <div>
                <div className="text-xs font-semibold text-[#4A2508] mb-2">Update Status</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={savingAction || selectedBooking.status === 'confirmed'}
                    onClick={() => handleStatusChange(selectedBooking, 'confirmed')}
                    className="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Confirm</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingAction || selectedBooking.status === 'completed'}
                    onClick={() => handleStatusChange(selectedBooking, 'completed')}
                    className="px-3 py-2.5 rounded-xl bg-[#B8610F] hover:bg-[#8F4A08] disabled:opacity-40 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Mark Completed</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingAction || selectedBooking.status === 'cancelled'}
                    onClick={() => handleStatusChange(selectedBooking, 'cancelled')}
                    className="px-3 py-2.5 rounded-xl border border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-40 text-xs font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Cancel &amp; Free Slot</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingAction}
                    onClick={() => handleDelete(selectedBooking)}
                    className="px-3 py-2.5 rounded-xl border border-neutral-300 text-neutral-700 hover:bg-neutral-100 disabled:opacity-40 text-xs font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Record</span>
                  </button>
                </div>
              </div>

              {/* Reschedule Date & Time */}
              {selectedBooking.status !== 'cancelled' && (
                <div className="pt-4 border-t border-[#E3B77A]/35 space-y-3">
                  <div className="text-xs font-semibold text-[#4A2508]">
                    Reschedule Date &amp; Time
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#6B6B6B] mb-1">New Date</label>
                      <input
                        type="date"
                        value={editDate}
                        onChange={(e) => setEditDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#6B6B6B] mb-1">New Time</label>
                      {checkingEditSlots ? (
                        <div className="py-2 text-xs text-[#6B6B6B]">Checking slots...</div>
                      ) : (
                        <select
                          value={editTime}
                          onChange={(e) => setEditTime(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
                        >
                          {availableEditTimes
                            .filter((t) => t.available || t.time === selectedBooking.time)
                            .map((t) => (
                              <option key={t.time} value={t.time}>
                                {t.label}
                              </option>
                            ))}
                        </select>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={
                      savingAction ||
                      (editDate === selectedBooking.date && editTime === selectedBooking.time)
                    }
                    onClick={handleReschedule}
                    className="w-full py-2.5 rounded-full bg-[#4A2508] hover:bg-[#141414] disabled:opacity-40 text-white text-xs font-medium transition-colors"
                  >
                    Save New Date &amp; Time
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Manual Walk-In / Phone Booking Modal */}
      {manualOpen && (
        <div className="fixed inset-0 z-50 bg-[#141414]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] border border-[#E3B77A] max-w-lg w-full p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-semibold text-[#141414]">
                Add Phone / Walk-In Booking
              </h2>
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#FFF3EA]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A2508] mb-1">Service *</label>
                  <select
                    value={mServiceId}
                    onChange={(e) => setMServiceId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (${s.price}
                        {s.priceSuffix})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A2508] mb-1">
                    Specialist
                  </label>
                  <select
                    value={mStaffId}
                    onChange={(e) => setMStaffId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
                  >
                    <option value="">Studio Specialist</option>
                    {team.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A2508] mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={mDate}
                    onChange={(e) => setMDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A2508] mb-1">Time *</label>
                  <input
                    type="time"
                    required
                    value={mTime}
                    onChange={(e) => setMTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A2508] mb-1">Status</label>
                  <select
                    value={mStatus}
                    onChange={(e) => setMStatus(e.target.value as BookingStatus)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
                  >
                    <option value="confirmed">Confirmed</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A2508] mb-1">
                  Guest Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={mName}
                  onChange={(e) => setMName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A2508] mb-1">Phone *</label>
                  <input
                    type="tel"
                    required
                    value={mPhone}
                    onChange={(e) => setMPhone(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A2508] mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={mEmail}
                    onChange={(e) => setMEmail(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A2508] mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={mNotes}
                  onChange={(e) => setMNotes(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setManualOpen(false)}
                  className="px-4 py-2.5 rounded-full border border-[#E3B77A] text-sm font-medium text-[#4A2508]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAction}
                  className="px-6 py-2.5 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] text-white text-sm font-medium inline-flex items-center gap-2"
                >
                  {savingAction && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Booking</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
