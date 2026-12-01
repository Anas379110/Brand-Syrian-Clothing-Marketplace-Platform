'use client';

import {useRouter} from 'next/navigation';
import {useState} from 'react';
import {formatPrice} from '../lib/api';

export default function BuyPanel({
  locale,
  slug,
  priceCents,
  stock,
  labels,
}: {
  locale: string;
  slug: string;
  priceCents: number;
  stock: number;
  labels: {quantity: string; buyNow: string; loginToBuy: string; currency: string; inStock: string; outOfStock: string; escrow: string};
}) {
  const [qty, setQty] = useState(1);
  const router = useRouter();
  const max = Math.min(stock, 10);
  const available = stock > 0;
  return (
    <div className="bg-white rounded-3xl ring-1 ring-souk-sand/70 shadow-[0_8px_30px_-12px_rgba(28,36,34,0.15)] p-6 space-y-5 md:sticky md:top-6">
      <div className="flex items-baseline gap-3">
        <span className="text-souk-emerald font-extrabold text-4xl">{formatPrice(priceCents, locale)}</span>
        <span className="text-souk-ink/50 font-semibold">{labels.currency}</span>
      </div>
      <p className={`font-bold flex items-center gap-2 ${available ? 'text-souk-emerald' : 'text-souk-amber'}`}>
        <span className={`w-2 h-2 rounded-full ${available ? 'bg-souk-emerald' : 'bg-souk-amber'}`} aria-hidden="true" />
        {available ? labels.inStock : labels.outOfStock}
      </p>
      {available && (
        <div className="space-y-2">
          <span className="text-sm font-bold text-souk-ink/70">{labels.quantity}</span>
          <div className="flex items-center gap-1 bg-souk-ivory rounded-full ring-1 ring-souk-sand w-fit">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="w-10 h-10 rounded-full font-extrabold text-lg hover:bg-souk-sand/60 active:scale-95 transition-all"
              aria-label="−"
            >
              −
            </button>
            <span className="w-10 text-center font-extrabold text-lg tabular-nums">
              {new Intl.NumberFormat(locale === 'ar' ? 'ar-SY' : 'en-US').format(qty)}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(max, q + 1))}
              className="w-10 h-10 rounded-full font-extrabold text-lg hover:bg-souk-sand/60 active:scale-95 transition-all"
              aria-label="+"
            >
              +
            </button>
          </div>
        </div>
      )}
      <button
        type="button"
        disabled={!available}
        onClick={() => router.push(`/${locale}/checkout?product=${slug}&qty=${qty}`)}
        className="w-full bg-souk-emerald text-souk-ivory font-extrabold text-lg rounded-full py-4 hover:bg-souk-emerald-deep hover:shadow-[0_10px_25px_-8px_rgba(13,92,77,0.5)] active:scale-[0.98] transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {labels.buyNow}
      </button>
      <p className="text-sm text-souk-ink/60 text-center">{labels.loginToBuy}</p>
      <p className="text-xs text-souk-ink/60 bg-souk-ivory rounded-2xl p-4 flex items-center gap-3">
        <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 text-souk-emerald" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3 L20 7 V12 C20 17 16 20 12 21 C8 20 4 17 4 12 V7 Z" />
          <path d="M9 12 L11 14 L15 10" />
        </svg>
        {labels.escrow}
      </p>
    </div>
  );
}
