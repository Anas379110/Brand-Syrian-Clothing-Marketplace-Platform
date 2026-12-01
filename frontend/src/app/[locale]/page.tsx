import {getTranslations} from 'next-intl/server';
import {Link} from '../../i18n/navigation';
import {api, formatPrice, type Product} from '../../lib/api';

export const dynamic = 'force-dynamic';

function ProductCard({product, locale, currency}: {product: Product; locale: string; currency: string}) {
  const title = locale === 'ar' ? product.titleAr : product.titleEn;
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow border border-souk-sand"
    >
      <div className="aspect-[4/3] bg-souk-sand flex items-center justify-center">
        <span className="text-5xl text-souk-emerald opacity-40 font-extrabold">{title.slice(0, 2)}</span>
      </div>
      <div className="p-4 space-y-2">
        <h3 className="font-bold text-lg leading-snug group-hover:text-souk-emerald transition-colors">{title}</h3>
        <div className="flex items-baseline gap-2">
          <span className="text-souk-emerald font-extrabold text-xl">{formatPrice(product.priceCents, locale)}</span>
          <span className="text-xs text-souk-ink/60">{currency}</span>
        </div>
      </div>
    </Link>
  );
}

export default async function HomePage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const [categories, page] = await Promise.all([api.categories(), api.products('?pageSize=8')]);
  return (
    <div>
      <section className="bg-souk-emerald text-souk-ivory">
        <div className="max-w-6xl mx-auto px-4 py-20 text-center space-y-6">
          <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight">{t('hero.title')}</h1>
          <p className="text-lg text-souk-sand max-w-2xl mx-auto">{t('hero.subtitle')}</p>
          <div className="pt-2">
            <Link
              href="/products"
              className="inline-block bg-souk-amber text-souk-ink font-bold rounded-full px-8 py-3 text-lg hover:bg-souk-sand transition-colors"
            >
              {t('hero.cta')}
            </Link>
          </div>
          <p className="text-sm text-souk-ivory/80">{t('hero.escrow')}</p>
        </div>
      </section>

      {categories && categories.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 pt-14">
          <h2 className="text-2xl font-extrabold mb-6">{t('sections.categories')}</h2>
          <div className="flex flex-wrap gap-3">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${c.slug}`}
                className="bg-white border border-souk-sand rounded-full px-5 py-2 font-semibold hover:border-souk-emerald hover:text-souk-emerald transition-colors"
              >
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="max-w-6xl mx-auto px-4 pt-14">
        <h2 className="text-2xl font-extrabold mb-6">{t('sections.latest')}</h2>
        {page && page.items.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {page.items.map((p) => (
              <ProductCard key={p.id} product={p} locale={locale} currency={t('products.currency')} />
            ))}
          </div>
        ) : (
          <p className="text-souk-ink/60">{t('products.empty')}</p>
        )}
      </section>
    </div>
  );
}
