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
        <p className="text-sm text-[#666666]">
          Newsletter signups collected from the public studio footer.
        </p>
        <button
          type="button"
          disabled={subscribers.length === 0}
          onClick={exportCsv}
          className="px-4 py-2.5 bg-[#111111] hover:bg-[#2B1E16] disabled:opacity-40 text-white text-xs font-medium uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="bg-white border border-[#E4E4E7] overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-sm text-[#666666]">
            <Loader2 className="w-5 h-5 animate-spin text-[#111111]" />
            <span>Loading subscribers...</span>
          </div>
        ) : subscribers.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#666666]">
            No newsletter subscribers yet.
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F5F5F6] border-b border-[#E4E4E7] text-[10px] uppercase tracking-[0.16em] text-[#666666]">
                <th className="py-3 px-5 font-semibold">Email Address</th>
                <th className="py-3 px-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E7]">
              {subscribers.map((sub) => (
                <tr key={sub.id} className="hover:bg-[#F5F5F6]/70">
                  <td className="py-3 px-5 font-medium text-[#111111]">{sub.email}</td>
                  <td className="py-3 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(sub.id)}
                      className="p-2 border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      aria-label={`Remove ${sub.email}`}
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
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
