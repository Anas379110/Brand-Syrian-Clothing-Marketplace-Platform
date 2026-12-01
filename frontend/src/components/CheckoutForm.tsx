'use client';

import {useRouter} from 'next/navigation';
import {useState, type FormEvent} from 'react';
import {formatPrice} from '../lib/api';

export default function CheckoutForm({
  locale,
  product,
  labels,
}: {
  locale: string;
  product: {id: string; title: string; priceCents: number; quantity: number};
  labels: {
    address: string; fullName: string; city: string; street: string; phone: string;
    payment: string; shamCash: string; cod: string; simulated: string;
    placeOrder: string; total: string; currency: string; error: string;
  };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [method, setMethod] = useState<'SHAM_CASH_SIM' | 'COD_SIM'>('SHAM_CASH_SIM');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setFailed(false);
    const form = new FormData(event.currentTarget);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({
          items: [{productId: product.id, quantity: product.quantity}],
          paymentMethod: method,
          address: {
            fullName: String(form.get('fullName') ?? ''),
            city: String(form.get('city') ?? ''),
            street: String(form.get('street') ?? ''),
            phone: String(form.get('phone') ?? ''),
          },
        }),
      });
      if (res.ok) {
        router.push(`/${locale}/orders`);
        router.refresh();
        return;
      }
      setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    'w-full rounded-2xl ring-1 ring-souk-sand bg-souk-ivory/50 px-5 py-3.5 font-semibold focus:outline-none focus:ring-2 focus:ring-souk-emerald transition-shadow placeholder:text-souk-ink/40';

  return (
    <form onSubmit={submit} className="grid md:grid-cols-[1fr_360px] gap-8 items-start">
      <div className="space-y-8">
        <section className="bg-white rounded-3xl ring-1 ring-souk-sand/70 p-7 space-y-5">
          <h2 className="font-extrabold text-xl">{labels.address}</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <input name="fullName" required minLength={2} maxLength={80} placeholder={labels.fullName} className={inputClass} />
            <input name="city" required minLength={2} maxLength={80} placeholder={labels.city} className={inputClass} />
          </div>
          <input name="street" required minLength={4} maxLength={200} placeholder={labels.street} className={inputClass} />
          <input name="phone" required minLength={6} maxLength={24} placeholder={labels.phone} dir="ltr" className={`${inputClass} text-left`} />
        </section>

        <section className="bg-white rounded-3xl ring-1 ring-souk-sand/70 p-7 space-y-5">
          <h2 className="font-extrabold text-xl">{labels.payment}</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {(['SHAM_CASH_SIM', 'COD_SIM'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`rounded-2xl ring-2 px-5 py-4 font-extrabold text-start transition-all ${
                  method === m ? 'ring-souk-emerald bg-souk-emerald/5 shadow-md' : 'ring-souk-sand hover:ring-souk-emerald/50'
                }`}
              >
                {m === 'SHAM_CASH_SIM' ? labels.shamCash : labels.cod}
              </button>
            ))}
          </div>
          <p className="text-xs font-bold text-souk-amber bg-souk-amber/10 rounded-2xl px-4 py-3">{labels.simulated}</p>
        </section>
      </div>

      <aside className="bg-white rounded-3xl ring-1 ring-souk-sand/70 shadow-[0_8px_30px_-12px_rgba(28,36,34,0.15)] p-6 space-y-5 md:sticky md:top-24">
        <p className="font-extrabold text-lg leading-snug">{product.title}</p>
        <div className="flex items-baseline justify-between border-t border-souk-sand/60 pt-4">
          <span className="font-bold text-souk-ink/60">{labels.total}</span>
          <span className="text-souk-emerald font-extrabold text-2xl">
            {formatPrice(product.priceCents * product.quantity, locale)} <span className="text-sm">{labels.currency}</span>
          </span>
        </div>
        {failed && <p className="text-sm font-bold text-souk-amber bg-souk-amber/10 rounded-2xl px-4 py-3 text-center">{labels.error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full bg-souk-emerald text-souk-ivory font-extrabold text-lg rounded-full py-4 hover:bg-souk-emerald-deep hover:shadow-[0_10px_25px_-8px_rgba(13,92,77,0.5)] active:scale-[0.98] transition-all duration-200 disabled:opacity-50"
        >
          {labels.placeOrder}
        </button>
      </aside>
    </form>
  );
}
