'use client';

import {useRouter} from 'next/navigation';
import {useState, type FormEvent} from 'react';

export default function CategoryForm({
  labels,
}: {
  labels: {slug: string; nameAr: string; nameEn: string; submit: string; error: string};
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setFailed(false);
    const form = new FormData(event.currentTarget);
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        slug: String(form.get('slug') ?? ''),
        nameAr: String(form.get('nameAr') ?? ''),
        nameEn: String(form.get('nameEn') ?? ''),
      }),
    });
    setBusy(false);
    if (!res.ok) {
      setFailed(true);
      return;
    }
    (event.target as HTMLFormElement).reset();
    router.refresh();
  };

  const input = 'w-full bg-white rounded-2xl ring-1 ring-souk-sand/80 px-5 py-3 font-semibold placeholder:text-souk-ink/35 focus:outline-none focus:ring-2 focus:ring-souk-emerald transition';

  return (
    <form onSubmit={submit} className="bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 space-y-4">
      <div className="grid sm:grid-cols-3 gap-4">
        <input name="slug" required minLength={2} maxLength={60} pattern="[a-z0-9-]+" placeholder={labels.slug} className={input} dir="ltr" />
        <input name="nameAr" required minLength={2} maxLength={80} placeholder={labels.nameAr} className={input} dir="rtl" />
        <input name="nameEn" required minLength={2} maxLength={80} placeholder={labels.nameEn} className={input} dir="ltr" />
      </div>
      {failed && <p className="text-souk-amber font-bold text-sm">{labels.error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="bg-souk-emerald text-souk-ivory font-extrabold rounded-full px-8 py-3 hover:bg-souk-emerald-deep active:scale-95 transition-all disabled:opacity-50"
      >
        {labels.submit}
      </button>
    </form>
  );
}
