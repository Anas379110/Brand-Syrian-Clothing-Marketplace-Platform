'use client';

import {useRouter} from 'next/navigation';
import {useState} from 'react';

export default function AdminDisputeActions({
  orderId,
  labels,
}: {
  orderId: string;
  labels: {refund: string; release: string; notePlaceholder: string};
}) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const resolve = async (action: 'refund' | 'release') => {
    setBusy(true);
    try {
      await fetch(`/api/admin/orders/${orderId}/resolve-dispute`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify(note.trim() ? {action, note: note.trim()} : {action}),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={labels.notePlaceholder}
        className="bg-souk-ivory rounded-full ring-1 ring-souk-sand px-4 py-2 text-sm font-semibold placeholder:text-souk-ink/35 focus:outline-none focus:ring-2 focus:ring-souk-emerald transition min-w-52"
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => resolve('refund')}
        className="bg-souk-amber text-souk-ivory font-extrabold rounded-full px-5 py-2 text-sm hover:brightness-95 active:scale-95 transition-all disabled:opacity-50"
      >
        {labels.refund}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => resolve('release')}
        className="bg-souk-emerald text-souk-ivory font-extrabold rounded-full px-5 py-2 text-sm hover:bg-souk-emerald-deep active:scale-95 transition-all disabled:opacity-50"
      >
        {labels.release}
      </button>
    </div>
  );
}
