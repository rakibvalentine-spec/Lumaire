import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Loader2, Plus, Trash2, X } from 'lucide-react';
import { SafeImage } from '../../components/BrandMark';
import { STUDIO_IMAGES } from '../../data/seedData';
import { SERVICE_CATEGORIES, Service, ServiceCategory } from '../../types/studio';
import {
  adminDeleteService,
  adminFetchServices,
  adminReorderServices,
  adminSaveService,
} from '../lib/firestoreAdmin';
import { useToast } from '../ToastContext';

const EMPTY_FORM = {
  name: '',
  category: 'Facial & Skincare' as ServiceCategory,
  price: 65,
  priceSuffix: '',
  durationMinutes: 60,
  description: '',
  imageUrl: STUDIO_IMAGES.facial,
  active: true,
};

export function ServicesPage() {
  const { showToast } = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadServices = async () => {
    setLoading(true);
    try {
      const list = await adminFetchServices();
      setServices(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load services.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadServices();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (svc: Service) => {
    setEditingId(svc.id);
    setForm({
      name: svc.name,
      category: svc.category,
      price: svc.price,
      priceSuffix: svc.priceSuffix || '',
      durationMinutes: svc.durationMinutes,
      description: svc.description,
      imageUrl: svc.imageUrl,
      active: svc.active,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const order = editingId
        ? services.find((s) => s.id === editingId)?.order || services.length + 1
        : services.length + 1;
      await adminSaveService({ ...form, order }, editingId || undefined);
      showToast(editingId ? 'Service updated.' : 'Service added.');
      setModalOpen(false);
      await loadServices();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save service.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (svc: Service) => {
    try {
      await adminSaveService({ ...svc, active: !svc.active }, svc.id);
      setServices((prev) =>
        prev.map((s) => (s.id === svc.id ? { ...s, active: !s.active } : s))
      );
      showToast(`${svc.name} ${!svc.active ? 'activated' : 'hidden'}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDelete = async (svc: Service) => {
    try {
      await adminDeleteService(svc.id);
      setServices((prev) => prev.filter((s) => s.id !== svc.id));
      showToast(`Deleted "${svc.name}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const moveOrder = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= services.length) return;
    const copy = [...services];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setServices(copy);
    try {
      await adminReorderServices(copy);
      showToast('Service order updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reorder failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-[#666666]">
          Manage treatments, pricing, duration, and visibility on the public website.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="px-5 py-2.5 bg-[#111111] hover:bg-[#2B1E16] text-white text-xs font-medium uppercase tracking-[0.14em] inline-flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Service</span>
        </button>
      </div>

      {loading ? (
        <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#666666]">
          <Loader2 className="w-5 h-5 animate-spin text-[#111111]" />
          <span>Loading services...</span>
        </div>
      ) : services.length === 0 ? (
        <div className="bg-white border border-[#E4E4E7] p-10 text-center text-sm text-[#666666]">
          No services in Firestore yet. Seed business data from the Dashboard or add your first
          service above.
        </div>
      ) : (
        <div className="bg-white border border-[#E4E4E7] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F5F5F6] border-b border-[#E4E4E7] text-[10px] uppercase tracking-[0.16em] text-[#666666]">
                <th className="py-3 px-4 font-semibold">Order</th>
                <th className="py-3 px-4 font-semibold">Service</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Price</th>
                <th className="py-3 px-4 font-semibold">Duration</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E7]">
              {services.map((svc, idx) => (
                <tr key={svc.id} className="hover:bg-[#F5F5F6]/70">
                  <td className="py-3 px-4">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveOrder(idx, -1)}
                        className="p-1 border border-[#E4E4E7] disabled:opacity-30 hover:border-[#111111] bg-white cursor-pointer"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === services.length - 1}
                        onClick={() => moveOrder(idx, 1)}
                        className="p-1 border border-[#E4E4E7] disabled:opacity-30 hover:border-[#111111] bg-white cursor-pointer"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 overflow-hidden shrink-0 border border-[#E4E4E7]">
                        <SafeImage src={svc.imageUrl} alt={svc.name} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <div className="font-semibold text-[#111111]">{svc.name}</div>
                        <div className="text-xs text-[#666666] line-clamp-1 max-w-xs">
                          {svc.description}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-[#666666]">{svc.category}</td>
                  <td className="py-3 px-4 font-semibold text-[#111111] tabular-nums">
                    ${svc.price}
                    {svc.priceSuffix}
                  </td>
                  <td className="py-3 px-4 tabular-nums">{svc.durationMinutes} min</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(svc)}
                      className={`px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] border cursor-pointer ${
                        svc.active
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-[#F5F5F6] text-[#666666] border-[#E4E4E7]'
                      }`}
                    >
                      {svc.active ? 'Active' : 'Hidden'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(svc)}
                        className="p-2 border border-[#E4E4E7] text-[#111111] hover:border-[#111111] cursor-pointer"
                        aria-label={`Edit ${svc.name}`}
                      >
                        <Edit3 className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(svc)}
                        className="p-2 border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        aria-label={`Delete ${svc.name}`}
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Service Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E4E4E7] max-w-lg w-full p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-2xl font-bold uppercase text-[#111111]">
                {editingId ? 'Edit Service' : 'Add New Service'}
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
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                  Service Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ServiceCategory })
                    }
                    className="w-full px-3 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Duration (minutes) *
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={480}
                    step={5}
                    required
                    value={form.durationMinutes}
                    onChange={(e) =>
                      setForm({ ...form, durationMinutes: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Price ($) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                    Price Suffix (e.g. &ldquo;+&rdquo;)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={form.priceSuffix}
                    onChange={(e) => setForm({ ...form, priceSuffix: e.target.value })}
                    placeholder="+"
                    className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                  Image URL *
                </label>
                <input
                  type="text"
                  required
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://... or /src/assets/images/..."
                  className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#111111] mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={400}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-[#111111]">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="accent-[#111111]"
                />
                <span>Active on public booking menu</span>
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
                  <span>Save Service</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
