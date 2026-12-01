'use client';

import {useRouter} from 'next/navigation';
import {useState} from 'react';

export interface VendorAction {
  href: string;
  label: string;
  kind: 'primary' | 'ghost';
}

export default function VendorActions({actions}: {actions: VendorAction[]}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (action: VendorAction) => {
    setBusy(action.href);
    try {
      await fetch(action.href, {method: 'POST'});
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <button
          key={action.href}
          type="button"
          disabled={busy !== null}
          onClick={() => run(action)}
          className={
            action.kind === 'primary'
              ? 'bg-souk-emerald text-souk-ivory font-extrabold rounded-full px-5 py-2 text-sm hover:bg-souk-emerald-deep active:scale-95 transition-all disabled:opacity-50'
              : 'bg-souk-ivory text-souk-ink font-bold rounded-full px-5 py-2 text-sm ring-1 ring-souk-sand hover:ring-souk-amber active:scale-95 transition-all disabled:opacity-50'
          }
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
