import {getTranslations} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {api, formatPrice} from '../../../../lib/api';

export const dynamic = 'force-dynamic';

export default async function ProductPage({
  params,
}: {
  params: Promise<{locale: string; slug: string}>;
}) {
  const {locale, slug} = await params;
  const t = await getTranslations({locale});
  const [product, reviewData] = await Promise.all([api.productBySlug(slug), api.reviews(slug)]);
  if (!product) notFound();
  const title = locale === 'ar' ? product.titleAr : product.titleEn;
  const desc = locale === 'ar' ? product.descAr : product.descEn;
  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-14">
      <div className="grid md:grid-cols-2 gap-10">
        <div className="aspect-square bg-souk-sand rounded-3xl flex items-center justify-center">
          <span className="text-8xl text-souk-emerald opacity-40 font-extrabold">{title.slice(0, 2)}</span>
        </div>
        <div className="space-y-6">
          <h1 className="text-3xl font-extrabold leading-snug">{title}</h1>
          {product.vendor && <p className="text-souk-ink/60 font-semibold">{product.vendor.storeName}</p>}
          <div className="flex items-baseline gap-3">
            <span className="text-souk-emerald font-extrabold text-4xl">{formatPrice(product.priceCents, locale)}</span>
            <span className="text-souk-ink/60">{t('products.currency')}</span>
          </div>
          <p className="leading-relaxed text-souk-ink/80">{desc}</p>
          <p className={`font-bold ${product.stock > 0 ? 'text-souk-emerald' : 'text-souk-amber'}`}>
            {product.stock > 0 ? t('products.stock') : t('products.outOfStock')}
          </p>
          <p className="text-sm text-souk-ink/60 border border-souk-sand rounded-2xl p-4 bg-white">{t('hero.escrow')}</p>
        </div>
      </div>

      <section className="space-y-6">
        <h2 className="text-2xl font-extrabold">
          {t('products.reviews')}
          {reviewData && reviewData.summary.count > 0 && reviewData.summary.average !== null && (
            <span className="text-souk-amber text-lg font-bold ms-3">
              {'★'.repeat(Math.round(reviewData.summary.average))}
              <span className="text-souk-ink/50 text-sm font-semibold ms-2">
                {new Intl.NumberFormat(locale === 'ar' ? 'ar-SY' : 'en-US').format(reviewData.summary.count)}
              </span>
            </span>
          )}
        </h2>
        {reviewData && reviewData.reviews.length > 0 ? (
          <ul className="space-y-4">
            {reviewData.reviews.map((r) => (
              <li key={r.id} className="bg-white border border-souk-sand rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{r.author.displayName}</span>
                  <span className="text-souk-amber font-extrabold">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                </div>
                <p className="text-souk-ink/80">{r.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-souk-ink/60">{t('products.empty')}</p>
        )}
      </section>
    </div>
  );
}
