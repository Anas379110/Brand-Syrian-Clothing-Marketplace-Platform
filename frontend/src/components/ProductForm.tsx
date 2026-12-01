'use client';

import {useRouter} from 'next/navigation';
import {useState, type FormEvent} from 'react';

export default function ProductForm({
  locale,
  categories,
  labels,
}: {
  locale: string;
  categories: {id: string; name: string}[];
  labels: {
    category: string; chooseCategory: string; titleAr: string; titleEn: string;
    descAr: string; descEn: string; price: string; stock: string; submit: string; error: string;
  };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setFailed(false);
    const form = new FormData(event.currentTarget);
    const res = await fetch('/api/vendor/products', {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        categoryId: String(form.get('categoryId') ?? ''),
        titleAr: String(form.get('titleAr') ?? ''),
        titleEn: String(form.get('titleEn') ?? ''),
        descAr: String(form.get('descAr') ?? ''),
        descEn: String(form.get('descEn') ?? ''),
        priceCents: Math.round(Number(form.get('price') ?? 0)),
        stock: Math.round(Number(form.get('stock') ?? 0)),
      }),
    });
    setBusy(false);
    if (!res.ok) {
      setFailed(true);
      return;
    }
    router.push(`/${locale}/dashboard/products`);
    router.refresh();
  };

  const input = 'w-full bg-white rounded-2xl ring-1 ring-souk-sand/80 px-5 py-3.5 font-semibold placeholder:text-souk-ink/35 focus:outline-none focus:ring-2 focus:ring-souk-emerald transition';
  const label = 'text-sm font-extrabold text-souk-ink/70';

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 space-y-5">
        <div className="space-y-2">
          <label className={label} htmlFor="categoryId">{labels.category}</label>
          <select id="categoryId" name="categoryId" required defaultValue="" className={input}>
            <option value="" disabled>{labels.chooseCategory}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="grid sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className={label} htmlFor="titleAr">{labels.titleAr}</label>
            <input id="titleAr" name="titleAr" required minLength={2} maxLength={120} className={input} dir="rtl" />
          </div>
          <div className="space-y-2">
            <label className={label} htmlFor="titleEn">{labels.titleEn}</label>
            <input id="titleEn" name="titleEn" required minLength={2} maxLength={120} className={input} dir="ltr" />
          </div>
        </div>
        <div className="space-y-2">
          <label className={label} htmlFor="descAr">{labels.descAr}</label>
          <textarea id="descAr" name="descAr" rows={3} maxLength={2000} className={input} dir="rtl" />
        </div>
        <div className="space-y-2">
          <label className={label} htmlFor="descEn">{labels.descEn}</label>
          <textarea id="descEn" name="descEn" rows={3} maxLength={2000} className={input} dir="ltr" />
        </div>
      </div>
      <div className="bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 grid sm:grid-cols-2 gap-5">
        <div className="space-y-2">
          <label className={label} htmlFor="price">{labels.price}</label>
          <input id="price" name="price" type="number" required min={0} max={1000000000} className={input} dir="ltr" />
        </div>
        <div className="space-y-2">
          <label className={label} htmlFor="stock">{labels.stock}</label>
          <input id="stock" name="stock" type="number" required min={0} max={1000000} className={input} dir="ltr" />
        </div>
      </div>
      {failed && <p className="text-souk-amber font-bold text-center">{labels.error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="w-full bg-souk-emerald text-souk-ivory font-extrabold rounded-full py-4 text-lg hover:bg-souk-emerald-deep active:scale-[0.99] transition-all disabled:opacity-50"
      >
        {labels.submit}
      </button>
    </form>
  );
}
