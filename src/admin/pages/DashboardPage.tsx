import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  Database,
  DollarSign,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { formatDateDisplay, formatDateISO, formatTimeDisplay } from '../../lib/calendarUtils';
import { Booking } from '../../types/studio';
import {
  adminFetchBookings,
  adminFetchServices,
  seedBusinessData,
} from '../lib/firestoreAdmin';
import { useToast } from '../ToastContext';

export function DashboardPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [servicesCount, setServicesCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bks, svcs] = await Promise.all([adminFetchBookings(), adminFetchServices()]);
      setBookings(bks);
      setServicesCount(svcs.length);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const todayISO = formatDateISO(new Date());

  const stats = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    const startISO = formatDateISO(startOfWeek);
    const endISO = formatDateISO(endOfWeek);

    const todaysBookings = bookings.filter(
      (b) => b.date === todayISO && b.status !== 'cancelled'
    );
    const pendingCount = bookings.filter((b) => b.status === 'pending').length;
    const weekBookings = bookings.filter(
      (b) => b.date >= startISO && b.date <= endISO && b.status !== 'cancelled'
    );
    const completedRevenue = bookings
      .filter((b) => b.status === 'completed')
      .reduce((acc, b) => acc + (Number(b.servicePrice) || 0), 0);

    const upcoming = bookings
      .filter((b) => b.date >= todayISO && (b.status === 'pending' || b.status === 'confirmed'))
      .sort((a, b) => `${a.date}_${a.time}`.localeCompare(`${b.date}_${b.time}`))
      .slice(0, 8);

    return {
      todayCount: todaysBookings.length,
      pendingCount,
      weekCount: weekBookings.length,
      completedRevenue,
      upcoming,
    };
  }, [bookings, todayISO]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedBusinessData();
      showToast('Sample business data seeded into Firestore.');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Seeding failed.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white border border-[#E4E4E7] animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-white border border-[#E4E4E7] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* One-time Seed Callout if Firestore services collection is empty */}
      {servicesCount === 0 && (
        <div className="bg-white border border-[#111111] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 bg-[#F5F5F6] border border-[#E4E4E7] text-[#111111] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold uppercase text-[#111111]">
                Initialize Studio Catalog in Firestore
              </h2>
              <p className="text-sm text-[#666666] mt-0.5">
                Populate your Firestore database with the 13 services, 3 team specialists, 4
                reviews, 8 gallery images, and Los Angeles business settings.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="px-5 py-2.5 bg-[#111111] hover:bg-[#2B1E16] disabled:opacity-50 text-white text-xs font-medium uppercase tracking-[0.14em] inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" strokeWidth={1.5} />}
            <span>Seed Business Data</span>
          </button>
        </div>
      )}

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E4E4E7] p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-[#525252] mb-3">
            <span>Today&apos;s Bookings</span>
            <CalendarCheck className="w-4 h-4 text-[#111111]" strokeWidth={1.5} />
          </div>
          <div className="font-display text-4xl font-bold text-[#111111] tabular-nums">
            {stats.todayCount}
          </div>
          <div className="text-sm text-[#525252] mt-1.5">{formatDateDisplay(todayISO)}</div>
        </div>

        <div className="bg-white border border-[#E4E4E7] p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-[#525252] mb-3">
            <span>Pending Confirmation</span>
            <Clock className="w-4 h-4 text-[#2B1E16]" strokeWidth={1.5} />
          </div>
          <div className="font-display text-4xl font-bold text-[#2B1E16] tabular-nums">
            {stats.pendingCount}
          </div>
          <div className="text-sm text-[#525252] mt-1.5">Awaiting studio review</div>
        </div>

        <div className="bg-white border border-[#E4E4E7] p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-[#525252] mb-3">
            <span>This Week&apos;s Bookings</span>
            <CalendarCheck className="w-4 h-4 text-[#111111]" strokeWidth={1.5} />
          </div>
          <div className="font-display text-4xl font-bold text-[#111111] tabular-nums">
            {stats.weekCount}
          </div>
          <div className="text-sm text-[#525252] mt-1.5">Active scheduled visits</div>
        </div>

        <div className="bg-white border border-[#E4E4E7] p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-[#525252] mb-3">
            <span>Completed Revenue</span>
            <DollarSign className="w-4 h-4 text-[#111111]" strokeWidth={1.5} />
          </div>
          <div className="font-display text-4xl font-bold text-[#111111] tabular-nums">
            ${stats.completedRevenue.toLocaleString()}
          </div>
          <div className="text-sm text-[#525252] mt-1.5">From completed treatments</div>
        </div>
      </div>

      {/* Upcoming Appointments Table */}
      <div className="bg-white border border-[#E4E4E7] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E4E4E7] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold uppercase text-[#111111]">
              Upcoming Appointments
            </h2>
            <p className="text-sm text-[#525252] mt-0.5">
              Next pending and confirmed appointments on the studio schedule.
            </p>
          </div>
          <Link
            to="/admin/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-medium uppercase tracking-[0.12em] text-[#111111] hover:underline underline-offset-4 whitespace-nowrap"
          >
            <span>Manage All</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {stats.upcoming.length === 0 ? (
          <div className="p-10 text-center text-base text-[#525252]">
            No upcoming appointments scheduled yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm sm:text-base">
              <thead>
                <tr className="bg-[#F5F5F6] border-b border-[#E4E4E7] text-xs uppercase tracking-[0.14em] text-[#525252]">
                  <th className="py-3.5 px-4 font-semibold">Reference</th>
                  <th className="py-3.5 px-4 font-semibold">Guest</th>
                  <th className="py-3.5 px-4 font-semibold">Service</th>
                  <th className="py-3.5 px-4 font-semibold">Specialist</th>
                  <th className="py-3.5 px-4 font-semibold">Date &amp; Time</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {stats.upcoming.map((bk) => (
                  <tr key={bk.id} className="hover:bg-[#F5F5F6]/70">
                    <td className="py-3.5 px-4 font-mono-num text-sm font-semibold text-[#111111]">
                      {bk.referenceCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#111111]">{bk.customerName}</div>
                      <div className="text-sm text-[#525252]">{bk.customerPhone}</div>
                    </td>
                    <td className="py-3.5 px-4 text-[#111111]">{bk.serviceName}</td>
                    <td className="py-3.5 px-4 text-[#525252]">{bk.staffName}</td>
                    <td className="py-3.5 px-4 tabular-nums text-[#111111]">
                      {formatDateDisplay(bk.date)} · {formatTimeDisplay(bk.time)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] border ${
                          bk.status === 'confirmed'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-[#2B1E16] text-white border-[#2B1E16]'
                        }`}
                      >
                        {bk.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Re-Seed / Sync Action */}
      {servicesCount !== null && servicesCount > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="text-sm text-[#525252] hover:text-[#111111] underline underline-offset-4 cursor-pointer"
          >
            {seeding ? 'Seeding...' : 'Re-seed default sample business data'}
          </button>
        </div>
      )}
    </div>
  );
}
