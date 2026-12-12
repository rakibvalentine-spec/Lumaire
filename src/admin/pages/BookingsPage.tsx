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

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [serviceFilter, setServiceFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editSlots, setEditSlots] = useState<SlotDoc[]>([]);
  const [checkingEditSlots, setCheckingEditSlots] = useState(false);
  const [savingAction, setSavingAction] = useState(false);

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
    const filteredSlots = editSlots.filter(
      (s) => s.bookingRef !== selectedBooking.referenceCode
    );
    return generateTimeSlotsForDate({
      dateStr: editDate,
      serviceId: selectedBooking.serviceId,
      serviceDuration: selectedBooking.serviceDuration,
      selectedStaffId: selectedBooking.staffId === 'studio' ? 'any' : selectedBooking.staffId,
      settings: { ...settings, minNoticeHours: 0 },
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
      <div className="bg-white border border-[#E4E4E7] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#666666] absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reference, guest, email, phone..."
              className="w-full pl-10 pr-4 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={exportCsv}
              className="px-4 py-2.5 border border-[#E4E4E7] text-xs font-medium uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] inline-flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="px-4 py-2.5 bg-[#111111] hover:bg-[#2B1E16] text-white text-xs font-medium uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Add Booking</span>
            </button>
          </div>
        </div>

        {/* Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#E4E4E7]">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#666666] mb-1.5">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | BookingStatus)}
              className="w-full px-3 py-2 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111]"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#666666] mb-1.5">
              Service
            </label>
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="w-full px-3 py-2 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111]"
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
            <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#666666] mb-1.5">
              From Date
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#666666] mb-1.5">
              To Date
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white border border-[#E4E4E7] overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#666666]">
            <Loader2 className="w-5 h-5 animate-spin text-[#111111]" />
            <span>Loading bookings...</span>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#666666]">
            No bookings match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F5F5F6] border-b border-[#E4E4E7] text-[10px] uppercase tracking-[0.16em] text-[#666666]">
                  <th className="py-3 px-4 font-semibold">Ref</th>
                  <th className="py-3 px-4 font-semibold">Guest</th>
                  <th className="py-3 px-4 font-semibold">Treatment</th>
                  <th className="py-3 px-4 font-semibold">Specialist</th>
                  <th className="py-3 px-4 font-semibold">Date &amp; Time</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {filteredBookings.map((bk) => (
                  <tr
                    key={bk.id}
                    onClick={() => setSelectedBooking(bk)}
                    className="hover:bg-[#F5F5F6]/70 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono-num text-xs font-semibold text-[#111111]">
                      {bk.referenceCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#111111]">{bk.customerName}</div>
                      <div className="text-xs text-[#666666]">{bk.customerEmail}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-[#111111]">{bk.serviceName}</div>
                      <div className="text-xs text-[#666666] tabular-nums">
                        ${bk.servicePrice}
                        {bk.servicePriceSuffix} · {bk.serviceDuration}m
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#666666]">{bk.staffName}</td>
                    <td className="py-3 px-4 tabular-nums">
                      <div>{formatDateDisplay(bk.date)}</div>
                      <div className="text-xs text-[#666666]">{formatTimeDisplay(bk.time)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] border ${
                          bk.status === 'confirmed'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : bk.status === 'completed'
                            ? 'bg-[#F5F5F6] text-[#111111] border-[#E4E4E7]'
                            : bk.status === 'cancelled'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-[#2B1E16] text-white border-[#2B1E16]'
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
                        className="px-3 py-1 border border-[#E4E4E7] text-[11px] font-medium uppercase tracking-[0.12em] text-[#111111] hover:border-[#111111] cursor-pointer"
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
            className="fixed inset-0 bg-black/50"
            onClick={() => setSelectedBooking(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 max-w-lg w-full bg-white h-full overflow-y-auto shadow-2xl border-l border-[#E4E4E7] p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4E4E7]">
                <div>
                  <div className="font-mono-num text-xs font-semibold text-[#666666]">
                    {selectedBooking.referenceCode}
                  </div>
                  <h2 className="font-display text-2xl font-bold uppercase text-[#111111] mt-0.5">
                    {selectedBooking.customerName}
                  </h2>
                  <p className="text-xs text-[#666666] mt-0.5">
                    {selectedBooking.customerEmail} · {selectedBooking.customerPhone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  className="p-2 border border-[#E4E4E7] hover:border-[#111111] cursor-pointer"
                  aria-label="Close booking drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Treatment Info */}
              <div className="bg-[#F5F5F6] border border-[#E4E4E7] p-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#666666]">Treatment</span>
                  <span className="font-semibold text-[#111111]">{selectedBooking.serviceName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">Specialist</span>
                  <span className="font-medium text-[#111111]">{selectedBooking.staffName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">Price &amp; Duration</span>
                  <span className="font-medium text-[#111111] tabular-nums">
                    ${selectedBooking.servicePrice}
                    {selectedBooking.servicePriceSuffix} ({selectedBooking.serviceDuration}m)
                  </span>
                </div>
                {selectedBooking.notes && (
                  <div className="pt-2.5 border-t border-[#E4E4E7]">
                    <div className="text-[10px] uppercase tracking-[0.14em] text-[#666666] mb-0.5">
                      Guest Notes
                    </div>
                    <p className="text-xs text-[#111111]">{selectedBooking.notes}</p>
                  </div>
                )}
              </div>

              {/* Status Actions */}
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-2.5">
                  Update Status
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={savingAction || selectedBooking.status === 'confirmed'}
                    onClick={() => handleStatusChange(selectedBooking, 'confirmed')}
                    className="px-3 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-medium uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Confirm</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingAction || selectedBooking.status === 'completed'}
                    onClick={() => handleStatusChange(selectedBooking, 'completed')}
                    className="px-3 py-2.5 bg-[#111111] hover:bg-[#2B1E16] disabled:opacity-40 text-white text-xs font-medium uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Completed</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingAction || selectedBooking.status === 'cancelled'}
                    onClick={() => handleStatusChange(selectedBooking, 'cancelled')}
                    className="px-3 py-2.5 border border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-40 text-xs font-medium uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Cancel Slot</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingAction}
                    onClick={() => handleDelete(selectedBooking)}
                    className="px-3 py-2.5 border border-[#E4E4E7] text-[#111111] hover:bg-[#F5F5F6] disabled:opacity-40 text-xs font-medium uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {/* Reschedule Date & Time */}
              {selectedBooking.status !== 'cancelled' && (
                <div className="pt-4 border-t border-[#E4E4E7] space-y-3">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#111111]">
                    Reschedule Date &amp; Time
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.14em] text-[#666666] mb-1">
                        New Date
                      </label>
                      <input
                        type="date"
                        value={editDate}
                        onChange={(e) => setEditDate(e.target.value)}
                        className="w-full px-3 py-2 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.14em] text-[#666666] mb-1">
                        New Time
                      </label>
                      {checkingEditSlots ? (
                        <div className="py-2 text-xs text-[#666666]">Checking slots...</div>
                      ) : (
                        <select
                          value={editTime}
                          onChange={(e) => setEditTime(e.target.value)}
                          className="w-full px-3 py-2 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111]"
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
                    className="w-full py-2.5 bg-[#2B1E16] hover:bg-[#111111] disabled:opacity-40 text-white text-xs font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E4E4E7] max-w-lg w-full p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-2xl font-bold uppercase text-[#111111]">
                Add Phone / Walk-In Booking
              </h2>
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                className="p-1.5 border border-[#E4E4E7] hover:border-[#111111] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Service *
                  </label>
                  <select
                    value={mServiceId}
                    onChange={(e) => setMServiceId(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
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
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Specialist
                  </label>
                  <select
                    value={mStaffId}
                    onChange={(e) => setMStaffId(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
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
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={mDate}
                    onChange={(e) => setMDate(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Time *
                  </label>
                  <input
                    type="time"
                    required
                    value={mTime}
                    onChange={(e) => setMTime(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Status
                  </label>
                  <select
                    value={mStatus}
                    onChange={(e) => setMStatus(e.target.value as BookingStatus)}
                    className="w-full px-3 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                  >
                    <option value="confirmed">Confirmed</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                  Guest Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={mName}
                  onChange={(e) => setMName(e.target.value)}
                  className="w-full px-3 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={mPhone}
                    onChange={(e) => setMPhone(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={mEmail}
                    onChange={(e) => setMEmail(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={mNotes}
                  onChange={(e) => setMNotes(e.target.value)}
                  className="w-full px-3 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setManualOpen(false)}
                  className="px-4 py-2.5 border border-[#E4E4E7] text-xs font-medium uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAction}
                  className="px-6 py-2.5 bg-[#111111] hover:bg-[#2B1E16] text-white text-xs font-medium uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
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
