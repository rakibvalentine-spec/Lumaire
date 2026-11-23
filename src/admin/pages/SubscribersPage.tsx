import React, { useEffect, useState } from 'react';
import { Download, Loader2, Trash2 } from 'lucide-react';
import { formatDateISO } from '../../lib/calendarUtils';
import { Subscriber } from '../../types/studio';
import { adminDeleteSubscriber, adminFetchSubscribers } from '../lib/firestoreAdmin';
import { useToast } from '../ToastContext';

export function SubscribersPage() {
  const { showToast } = useToast();
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetchSubscribers()
      .then(setSubscribers)
      .catch((err) =>
        showToast(err instanceof Error ? err.message : 'Failed to load subscribers.', 'error')
      )
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await adminDeleteSubscriber(id);
      setSubscribers((prev) => prev.filter((s) => s.id !== id));
      showToast('Subscriber removed.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const exportCsv = () => {
    const rows = subscribers.map((s) => s.email);
    const csv = ['Email', ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lumiere-subscribers-${formatDateISO(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-[#6B6B6B]">
          Newsletter signups collected from the public studio footer.
        </p>
        <button
          type="button"
          disabled={subscribers.length === 0}
          onClick={exportCsv}
          className="px-4 py-2.5 rounded-full bg-[#B8610F] hover:bg-[#8F4A08] disabled:opacity-50 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="bg-white rounded-[20px] border border-[#E3B77A]/70 shadow-luxury overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#6B6B6B]">
            <Loader2 className="w-5 h-5 animate-spin text-[#B8610F]" />
            <span>Loading subscribers...</span>
          </div>
        ) : subscribers.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#6B6B6B]">
            No newsletter subscribers yet.
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F7F6F4] border-b border-[#E3B77A]/40 text-xs text-[#6B6B6B]">
                <th className="py-3 px-5 font-semibold">Email Address</th>
                <th className="py-3 px-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3B77A]/25">
              {subscribers.map((sub) => (
                <tr key={sub.id} className="hover:bg-[#FFF3EA]/40">
                  <td className="py-3 px-5 font-medium text-[#141414]">{sub.email}</td>
                  <td className="py-3 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(sub.id)}
                      className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      aria-label={`Remove ${sub.email}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
