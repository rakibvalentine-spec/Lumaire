import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { SafeImage } from '../../components/BrandMark';
import { GalleryItem } from '../../types/studio';
import {
  adminAddGalleryItem,
  adminDeleteGalleryItem,
  adminFetchGallery,
} from '../lib/firestoreAdmin';
import { useToast } from '../ToastContext';

export function GalleryPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Skincare');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const loadGallery = async () => {
    setLoading(true);
    try {
      const list = await adminFetchGallery();
      setItems(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load gallery.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadGallery();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) return;
    setSaving(true);
    try {
      await adminAddGalleryItem({
        title: title.trim(),
        category: category.trim() || 'Studio',
        imageUrl: imageUrl.trim(),
        order: items.length + 1,
      });
      showToast('Gallery photo added.');
      setTitle('');
      setImageUrl('');
      await loadGallery();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add image.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteGalleryItem(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      showToast('Gallery photo removed.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Add URL Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-[20px] border border-[#E3B77A]/70 p-5 sm:p-6 shadow-luxury space-y-4"
      >
        <h2 className="font-display text-xl font-semibold text-[#141414]">Add Photo by URL</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Caption / Title"
            className="px-3.5 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
          />
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category (e.g. Skincare)"
            className="px-3.5 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
          />
          <input
            type="text"
            required
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Image URL (https://...)"
            className="px-3.5 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Add Photo</span>
          </button>
        </div>
      </form>

      {/* Grid */}
      {loading ? (
        <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#6B6B6B]">
          <Loader2 className="w-5 h-5 animate-spin text-[#B8610F]" />
          <span>Loading gallery...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-[20px] border border-[#E3B77A]/70 p-10 text-center text-sm text-[#6B6B6B]">
          No gallery items stored in Firestore yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-[20px] border border-[#E3B77A]/70 overflow-hidden shadow-luxury flex flex-col justify-between"
            >
              <div className="aspect-[4/3] bg-[#F7F6F4] overflow-hidden">
                <SafeImage src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#B8610F]">{item.category}</div>
                  <div className="text-sm font-semibold text-[#141414] truncate">{item.title}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 shrink-0"
                  aria-label={`Delete ${item.title}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
