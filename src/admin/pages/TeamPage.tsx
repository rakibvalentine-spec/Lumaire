import React, { useEffect, useState } from 'react';
import { Edit3, Loader2, Plus, Trash2, X } from 'lucide-react';
import { SafeImage } from '../../components/BrandMark';
import { DEFAULT_SERVICES, STUDIO_IMAGES } from '../../data/seedData';
import { Service, TeamMember } from '../../types/studio';
import {
  adminDeleteTeamMember,
  adminFetchServices,
  adminFetchTeam,
  adminSaveTeamMember,
} from '../lib/firestoreAdmin';
import { useToast } from '../ToastContext';

const DAYS = [
  { idx: 0, label: 'Sun' },
  { idx: 1, label: 'Mon' },
  { idx: 2, label: 'Tue' },
  { idx: 3, label: 'Wed' },
  { idx: 4, label: 'Thu' },
  { idx: 5, label: 'Fri' },
  { idx: 6, label: 'Sat' },
];

const EMPTY_TEAM = {
  name: '',
  role: '',
  bio: '',
  photoUrl: STUDIO_IMAGES.teamSarah,
  serviceIds: [] as string[],
  workingDays: [1, 2, 3, 4, 5, 6],
  active: true,
};

export function TeamPage() {
  const { showToast } = useToast();
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [services, setServices] = useState<Service[]>(DEFAULT_SERVICES);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_TEAM);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tm, svcs] = await Promise.all([adminFetchTeam(), adminFetchServices()]);
      setTeam(tm);
      setServices(svcs.length ? svcs : DEFAULT_SERVICES);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load team.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openEdit = (member: TeamMember) => {
    setEditingId(member.id);
    setForm({
      name: member.name,
      role: member.role,
      bio: member.bio,
      photoUrl: member.photoUrl,
      serviceIds: member.serviceIds,
      workingDays: member.workingDays,
      active: member.active,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const order = editingId
        ? team.find((m) => m.id === editingId)?.order || team.length + 1
        : team.length + 1;
      await adminSaveTeamMember({ ...form, order }, editingId || undefined);
      showToast(editingId ? 'Team member updated.' : 'Team member added.');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (member: TeamMember) => {
    try {
      await adminDeleteTeamMember(member.id);
      setTeam((prev) => prev.filter((m) => m.id !== member.id));
      showToast(`Removed ${member.name}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const toggleDay = (dayIdx: number) => {
    setForm((prev) => ({
      ...prev,
      workingDays: prev.workingDays.includes(dayIdx)
        ? prev.workingDays.filter((d) => d !== dayIdx)
        : [...prev.workingDays, dayIdx].sort(),
    }));
  };

  const toggleService = (svcId: string) => {
    setForm((prev) => ({
      ...prev,
      serviceIds: prev.serviceIds.includes(svcId)
        ? prev.serviceIds.filter((id) => id !== svcId)
        : [...prev.serviceIds, svcId],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-[#666666]">
          Manage specialists, assigned services, and weekly working schedules.
        </p>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setForm(EMPTY_TEAM);
            setModalOpen(true);
          }}
          className="px-5 py-2.5 bg-[#111111] hover:bg-[#2B1E16] text-white text-xs font-medium uppercase tracking-[0.14em] inline-flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Team Member</span>
        </button>
      </div>

      {loading ? (
        <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#666666]">
          <Loader2 className="w-5 h-5 animate-spin text-[#111111]" />
          <span>Loading team...</span>
        </div>
      ) : team.length === 0 ? (
        <div className="bg-white border border-[#E4E4E7] p-10 text-center text-sm text-[#666666]">
          No team members in Firestore yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {team.map((member) => (
            <div
              key={member.id}
              className="bg-white border border-[#E4E4E7] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] overflow-hidden bg-[#F5F5F6]">
                  <SafeImage
                    src={member.photoUrl}
                    alt={member.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#666666]">
                      {member.role}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] border ${
                        member.active
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-[#F5F5F6] text-[#666666] border-[#E4E4E7]'
                      }`}
                    >
                      {member.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold uppercase text-[#111111]">
                    {member.name}
                  </h3>
                  <p className="text-xs text-[#666666] mt-1.5 line-clamp-2">{member.bio}</p>
                  <div className="mt-3 text-xs text-[#111111]">
                    Working:{' '}
                    {DAYS.filter((d) => member.workingDays.includes(d.idx))
                      .map((d) => d.label)
                      .join(', ') || 'None'}
                  </div>
                </div>
              </div>
              <div className="px-5 py-3.5 border-t border-[#E4E4E7] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(member)}
                  className="px-3 py-1.5 border border-[#E4E4E7] text-xs font-medium text-[#111111] hover:border-[#111111] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(member)}
                  className="px-3 py-1.5 border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E4E4E7] max-w-lg w-full p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-2xl font-bold uppercase text-[#111111]">
                {editingId ? 'Edit Team Member' : 'Add Team Member'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 border border-[#E4E4E7] hover:border-[#111111] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Role *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                  Photo URL *
                </label>
                <input
                  type="text"
                  required
                  value={form.photoUrl}
                  onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                  Bio *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                />
              </div>

              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-2">
                  Working Days
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((d) => {
                    const active = form.workingDays.includes(d.idx);
                    return (
                      <button
                        key={d.idx}
                        type="button"
                        onClick={() => toggleDay(d.idx)}
                        className={`px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                          active
                            ? 'bg-[#111111] border-[#111111] text-white'
                            : 'bg-[#F5F5F6] text-[#111111] border-[#E4E4E7]'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-2">
                  Services Performed
                </div>
                <div className="max-h-36 overflow-y-auto border border-[#E4E4E7] p-3 space-y-1.5 bg-[#F5F5F6]">
                  {services.map((svc) => (
                    <label key={svc.id} className="flex items-center gap-2 text-xs text-[#111111]">
                      <input
                        type="checkbox"
                        checked={form.serviceIds.includes(svc.id)}
                        onChange={() => toggleService(svc.id)}
                        className="accent-[#111111]"
                      />
                      <span>{svc.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-[#111111]">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="accent-[#111111]"
                />
                <span>Active on public site</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 border border-[#E4E4E7] text-xs font-medium uppercase tracking-[0.14em] text-[#111111] hover:border-[#111111] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-[#111111] hover:bg-[#2B1E16] text-white text-xs font-medium uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Member</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
