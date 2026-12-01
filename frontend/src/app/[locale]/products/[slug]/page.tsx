import {getTranslations} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {api} from '../../../../lib/api';
import ProductArt, {artKind} from '../../../../components/ProductArt';
import BuyPanel from '../../../../components/BuyPanel';
import EmptyState from '../../../../components/EmptyState';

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
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-16">
      <div className="grid md:grid-cols-[1.2fr_1fr] gap-10 items-start">
        <div className="space-y-6">
          <div className="rounded-3xl overflow-hidden ring-1 ring-souk-sand/70 shadow-[0_8px_30px_-12px_rgba(28,36,34,0.15)]">
            <ProductArt slug={product.slug} kind={artKind(product.category?.slug)} title={title} className="w-full aspect-[4/3]" />
          </div>
          <div className="space-y-4">
            <h1 className="text-3xl sm:text-4xl font-extrabold leading-snug">{title}</h1>
            {product.vendor && (
              <div className="inline-flex items-center gap-4 bg-white ring-1 ring-souk-sand/70 rounded-2xl px-5 py-3.5 shadow-[0_1px_3px_rgba(28,36,34,0.06)]">
                <div className="w-11 h-11 rounded-xl bg-souk-emerald text-souk-ivory flex items-center justify-center font-extrabold">
                  {product.vendor.storeName.slice(0, 1)}
                </div>
                <div>
                  <p className="text-xs font-bold text-souk-ink/50">{t('products.soldBy')}</p>
                  <p className="font-extrabold text-souk-emerald">{product.vendor.storeName}</p>
                </div>
              </div>
            )}
            <p className="leading-loose text-souk-ink/80 text-lg">{desc}</p>
          </div>
        </div>
        <BuyPanel
          locale={locale}
          slug={product.slug}
          priceCents={product.priceCents}
          stock={product.stock}
          labels={{
            quantity: t('products.quantity'),
            buyNow: t('products.buyNow'),
            loginToBuy: t('products.loginToBuy'),
            currency: t('products.currency'),
            inStock: t('products.stock'),
            outOfStock: t('products.outOfStock'),
            escrow: t('hero.escrow'),
          }}
        />
      </div>

      <section className="space-y-8 max-w-3xl">
        <h2 className="text-3xl font-extrabold flex items-center gap-4">
          <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
          {t('products.reviews')}
          {reviewData && reviewData.summary.count > 0 && reviewData.summary.average !== null && (
            <span className="text-souk-amber text-xl font-bold">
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
              <li key={r.id} className="bg-white ring-1 ring-souk-sand/70 rounded-3xl p-6 space-y-3 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold">{r.author.displayName}</span>
                  <span className="text-souk-amber font-extrabold tracking-wide">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                </div>
                <p className="text-souk-ink/80 leading-relaxed">{r.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={t('empty.reviews')} hint={t('empty.reviewsHint')} />
        )}
      </section>
    </div>
  );
}
