import React, { useEffect, useState } from 'react';
import { Check, EyeOff, Loader2, Plus, Star, Trash2 } from 'lucide-react';
import { Review } from '../../types/studio';
import {
  adminAddReview,
  adminDeleteReview,
  adminFetchReviews,
  adminToggleReviewApproval,
} from '../lib/firestoreAdmin';
import { useToast } from '../ToastContext';

export function ReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const [clientName, setClientName] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [rating, setRating] = useState(5);
  const [dateLabel, setDateLabel] = useState('November 2026');
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const list = await adminFetchReviews();
      setReviews(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load reviews.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReviews();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminAddReview({
        clientName,
        serviceName,
        rating,
        dateLabel,
        comment,
        approved: true,
      });
      showToast('Review added and published.');
      setClientName('');
      setServiceName('');
      setComment('');
      await loadReviews();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add review.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (rev: Review) => {
    try {
      await adminToggleReviewApproval(rev.id, !rev.approved);
      setReviews((prev) =>
        prev.map((r) => (r.id === rev.id ? { ...r, approved: !r.approved } : r))
      );
      showToast(rev.approved ? 'Review hidden from public site.' : 'Review approved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteReview(id);
      setReviews((prev) => prev.filter((r) => r.id !== id));
      showToast('Review deleted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-[20px] border border-[#E3B77A]/70 p-5 sm:p-6 shadow-luxury space-y-4"
      >
        <h2 className="font-display text-xl font-semibold text-[#141414]">
          Add Verified Client Review
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Client Name"
            className="px-3.5 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
          />
          <input
            type="text"
            required
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            placeholder="Treatment (e.g. Hydrating Facial)"
            className="px-3.5 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
          />
          <input
            type="text"
            required
            value={dateLabel}
            onChange={(e) => setDateLabel(e.target.value)}
            placeholder="Date label"
            className="px-3.5 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
          />
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="px-3.5 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} Stars
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            minLength={5}
            maxLength={600}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Client testimonial quote..."
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E3B77A] bg-[#F7F6F4] text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] text-white text-sm font-medium inline-flex items-center justify-center gap-2 shrink-0"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Publish Review</span>
          </button>
        </div>
      </form>

      {loading ? (
        <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#6B6B6B]">
          <Loader2 className="w-5 h-5 animate-spin text-[#B8610F]" />
          <span>Loading reviews...</span>
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-white rounded-[20px] border border-[#E3B77A]/70 p-10 text-center text-sm text-[#6B6B6B]">
          No reviews in Firestore yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-white rounded-[20px] border border-[#E3B77A]/70 p-5 shadow-luxury flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < rev.rating ? 'text-[#B8610F] fill-[#B8610F]' : 'text-neutral-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      rev.approved
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-neutral-200 text-neutral-700'
                    }`}
                  >
                    {rev.approved ? 'Approved' : 'Hidden'}
                  </span>
                </div>
                <p className="text-sm text-[#141414] leading-relaxed">“{rev.comment}”</p>
              </div>

              <div className="pt-3 border-t border-[#E3B77A]/25 flex items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="font-semibold text-[#4A2508]">{rev.clientName}</span>
                  <span className="text-[#6B6B6B]">
                    {' '}
                    · {rev.serviceName} ({rev.dateLabel})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggle(rev)}
                    className="px-3 py-1.5 rounded-lg border border-[#E3B77A]/70 text-xs font-medium text-[#4A2508] hover:bg-[#FFF3EA] inline-flex items-center gap-1"
                  >
                    {rev.approved ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(rev.id)}
                    className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                    aria-label="Delete review"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
