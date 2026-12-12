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
        className="bg-white border border-[#E4E4E7] p-5 sm:p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-bold uppercase text-[#111111]">
          Add Verified Client Review
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Client Name"
            className="px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
          />
          <input
            type="text"
            required
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            placeholder="Treatment (e.g. Hydrating Facial)"
            className="px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
          />
          <input
            type="text"
            required
            value={dateLabel}
            onChange={(e) => setDateLabel(e.target.value)}
            placeholder="Date label"
            className="px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
          />
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm"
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
            className="flex-1 px-3.5 py-2.5 border border-[#E4E4E7] bg-[#F5F5F6] text-sm focus:outline-none focus:border-[#111111] focus:bg-white"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-[#111111] hover:bg-[#2B1E16] text-white text-xs font-medium uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Publish Review</span>
          </button>
        </div>
      </form>

      {loading ? (
        <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#666666]">
          <Loader2 className="w-5 h-5 animate-spin text-[#111111]" />
          <span>Loading reviews...</span>
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-white border border-[#E4E4E7] p-10 text-center text-sm text-[#666666]">
          No reviews in Firestore yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-white border border-[#E4E4E7] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < rev.rating ? 'text-[#111111] fill-[#111111]' : 'text-[#D4D4D8]'
                        }`}
                      />
                    ))}
                  </div>
                  <span
                    className={`px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] border ${
                      rev.approved
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-[#F5F5F6] text-[#666666] border-[#E4E4E7]'
                    }`}
                  >
                    {rev.approved ? 'Approved' : 'Hidden'}
                  </span>
                </div>
                <p className="text-sm text-[#111111] leading-relaxed">“{rev.comment}”</p>
              </div>

              <div className="pt-3 border-t border-[#E4E4E7] flex items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="font-semibold text-[#111111]">{rev.clientName}</span>
                  <span className="text-[#666666]">
                    {' '}
                    · {rev.serviceName} ({rev.dateLabel})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggle(rev)}
                    className="px-3 py-1.5 border border-[#E4E4E7] text-xs font-medium text-[#111111] hover:border-[#111111] inline-flex items-center gap-1 cursor-pointer"
                  >
                    {rev.approved ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Approve</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(rev.id)}
                    className="p-1.5 border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    aria-label="Delete review"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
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
