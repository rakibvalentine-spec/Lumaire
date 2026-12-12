import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Save, X } from 'lucide-react';
import { DEFAULT_SETTINGS } from '../../data/seedData';
import { BusinessSettings, DayKey } from '../../types/studio';
import { adminFetchSettings, adminSaveSettings } from '../lib/firestoreAdmin';
import { useToast } from '../ToastContext';

const DAYS: { key: DayKey; label: string }[] = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' },
];

export function SettingsPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newBlockedDate, setNewBlockedDate] = useState('');

  useEffect(() => {
    adminFetchSettings()
      .then(setSettings)
      .catch((err) =>
        showToast(err instanceof Error ? err.message : 'Failed to load settings.', 'error')
      )
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminSaveSettings(settings);
      showToast('Business settings saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const addBlockedDate = () => {
    if (!newBlockedDate || settings.blockedDates.includes(newBlockedDate)) return;
    setSettings((prev) => ({
      ...prev,
      blockedDates: [...prev.blockedDates, newBlockedDate].sort(),
    }));
    setNewBlockedDate('');
  };

  const removeBlockedDate = (dateStr: string) => {
    setSettings((prev) => ({
      ...prev,
      blockedDates: prev.blockedDates.filter((d) => d !== dateStr),
    }));
  };

  if (loading) {
    return (
      <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#666666]">
        <Loader2 className="w-5 h-5 animate-spin text-[#111111]" />
        <span>Loading studio settings...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      {/* Studio Info & Contact */}
      <div className="bg-white border border-[#E4E4E7] p-6 space-y-4">
        <h2 className="font-display text-lg font-bold uppercase text-[#111111]">
          Studio Contact &amp; Socials
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Studio Name
            </label>
            <input
              type="text"
              required
              value={settings.studioName}
              onChange={(e) => setSettings({ ...settings, studioName: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Tagline
            </label>
            <input
              type="text"
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Address
            </label>
            <input
              type="text"
              required
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Phone
            </label>
            <input
              type="text"
              required
              value={settings.phone}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Instagram
            </label>
            <input
              type="text"
              value={settings.instagram}
              onChange={(e) => setSettings({ ...settings, instagram: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Website
            </label>
            <input
              type="text"
              value={settings.website}
              onChange={(e) => setSettings({ ...settings, website: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Hero Promo Card Control */}
      <div className="bg-white border border-[#E4E4E7] p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold uppercase text-[#111111]">
              Hero Floating Promo Card
            </h2>
            <p className="text-xs text-[#666666] mt-0.5">
              Toggle and customize the promotional card on the public hero banner.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#111111]">
            <input
              type="checkbox"
              checked={settings.promoCardEnabled}
              onChange={(e) =>
                setSettings({ ...settings, promoCardEnabled: e.target.checked })
              }
              className="accent-[#111111]"
            />
            <span>Show Promo Card</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Badge Text
            </label>
            <input
              type="text"
              value={settings.promoBadge}
              onChange={(e) => setSettings({ ...settings, promoBadge: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Promo Title
            </label>
            <input
              type="text"
              value={settings.promoTitle}
              onChange={(e) => setSettings({ ...settings, promoTitle: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Promo Subtitle
            </label>
            <input
              type="text"
              value={settings.promoSubtitle}
              onChange={(e) => setSettings({ ...settings, promoSubtitle: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
            />
          </div>
        </div>
      </div>

      {/* Scheduling & Opening Hours */}
      <div className="bg-white border border-[#E4E4E7] p-6 space-y-5">
        <h2 className="font-display text-lg font-bold uppercase text-[#111111]">
          Opening Hours &amp; Scheduling Rules
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Slot Grid Interval (minutes)
            </label>
            <select
              value={settings.slotIntervalMinutes}
              onChange={(e) =>
                setSettings({ ...settings, slotIntervalMinutes: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
            >
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={60}>60 minutes</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
              Minimum Advance Notice (hours)
            </label>
            <input
              type="number"
              min={0}
              max={72}
              value={settings.minNoticeHours}
              onChange={(e) =>
                setSettings({ ...settings, minNoticeHours: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
            />
          </div>
        </div>

        <div className="space-y-2 pt-2">
          {DAYS.map(({ key, label }) => {
            const sched = settings.hours[key];
            return (
              <div
                key={key}
                className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#F5F5F6] border border-[#E4E4E7]"
              >
                <span className="w-28 text-sm font-medium text-[#111111]">{label}</span>
                <label className="inline-flex items-center gap-2 text-xs text-[#666666]">
                  <input
                    type="checkbox"
                    checked={sched.closed}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        hours: {
                          ...settings.hours,
                          [key]: { ...sched, closed: e.target.checked },
                        },
                      })
                    }
                    className="accent-[#111111]"
                  />
                  <span>Closed</span>
                </label>

                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    disabled={sched.closed}
                    value={sched.open}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        hours: {
                          ...settings.hours,
                          [key]: { ...sched, open: e.target.value },
                        },
                      })
                    }
                    className="px-2.5 py-1.5 border border-[#E4E4E7] bg-white text-xs disabled:opacity-40"
                  />
                  <span className="text-xs text-[#666666]">to</span>
                  <input
                    type="time"
                    disabled={sched.closed}
                    value={sched.close}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        hours: {
                          ...settings.hours,
                          [key]: { ...sched, close: e.target.value },
                        },
                      })
                    }
                    className="px-2.5 py-1.5 border border-[#E4E4E7] bg-white text-xs disabled:opacity-40"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Blocked Dates / Holidays */}
        <div className="pt-4 border-t border-[#E4E4E7]">
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#111111] mb-2.5">
            Blocked Dates &amp; Studio Holidays
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <input
              type="date"
              value={newBlockedDate}
              onChange={(e) => setNewBlockedDate(e.target.value)}
              className="px-3.5 py-2 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
            />
            <button
              type="button"
              onClick={addBlockedDate}
              className="px-4 py-2 border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-white text-xs font-medium uppercase tracking-[0.14em] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Block Date</span>
            </button>
          </div>
          {settings.blockedDates.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {settings.blockedDates.map((d) => (
                <span
                  key={d}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F5F5F6] border border-[#E4E4E7] text-xs font-medium text-[#111111] tabular-nums"
                >
                  <span>{d}</span>
                  <button
                    type="button"
                    onClick={() => removeBlockedDate(d)}
                    aria-label={`Unblock ${d}`}
                    className="hover:text-red-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-7 py-3 bg-[#111111] hover:bg-[#2B1E16] disabled:opacity-50 text-white text-xs font-medium uppercase tracking-[0.16em] inline-flex items-center gap-2 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" strokeWidth={1.5} />}
          <span>Save All Settings</span>
        </button>
      </div>
    </form>
  );
}
