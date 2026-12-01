import {getTranslations} from 'next-intl/server';
import {Link} from '../../i18n/navigation';
import {api} from '../../lib/api';
import ProductCard from '../../components/ProductCard';

export const dynamic = 'force-dynamic';

function HeroPattern() {
  return (
    <svg className="absolute inset-0 w-full h-full opacity-[0.07]" aria-hidden="true">
      <defs>
        <pattern id="souk" width="72" height="72" patternUnits="userSpaceOnUse">
          <path d="M36 6 L66 36 L36 66 L6 36 Z" fill="none" stroke="white" strokeWidth="1.5" />
          <circle cx="36" cy="36" r="4" fill="white" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#souk)" />
    </svg>
  );
}

export default async function HomePage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const [categories, page] = await Promise.all([api.categories(), api.products('?pageSize=8')]);
  const trust = t.raw('hero.trust') as string[];
  const whyKeys = ['escrow', 'local', 'delivery'] as const;
  return (
    <div>
      <section className="relative bg-souk-emerald text-souk-ivory overflow-hidden">
        <HeroPattern />
        <div className="absolute -top-32 -start-32 w-96 h-96 rounded-full bg-souk-amber/20 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-40 -end-24 w-[28rem] h-[28rem] rounded-full bg-souk-emerald-deep/60 blur-3xl" aria-hidden="true" />
        <div className="relative max-w-6xl mx-auto px-4 py-24 sm:py-28 text-center space-y-8">
          <h1 className="text-4xl sm:text-6xl font-extrabold leading-[1.15] tracking-tight">{t('hero.title')}</h1>
          <p className="text-lg sm:text-xl text-souk-sand max-w-2xl mx-auto leading-relaxed">{t('hero.subtitle')}</p>
          <div className="pt-2">
            <Link
              href="/products"
              className="inline-block bg-souk-amber text-souk-ink font-extrabold rounded-full px-10 py-4 text-lg shadow-[0_10px_30px_-8px_rgba(201,138,45,0.6)] hover:bg-souk-sand hover:scale-[1.03] active:scale-100 transition-all duration-200"
            >
              {t('hero.cta')}
            </Link>
          </div>
          <ul className="flex flex-wrap justify-center gap-x-10 gap-y-3 pt-4 text-sm font-bold text-souk-ivory/90">
            {trust.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-souk-amber" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {categories && categories.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 pt-16">
          <h2 className="text-3xl font-extrabold mb-8 flex items-center gap-4">
            <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
            {t('sections.categories')}
          </h2>
          <div className="flex flex-wrap gap-3">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${c.slug}`}
                className="bg-white ring-1 ring-souk-sand rounded-full px-6 py-2.5 font-bold hover:ring-souk-emerald hover:text-souk-emerald hover:shadow-md transition-all duration-200"
              >
                {locale === 'ar' ? c.nameAr : c.nameEn}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="max-w-6xl mx-auto px-4 pt-16">
        <h2 className="text-3xl font-extrabold mb-8 flex items-center gap-4">
          <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
          {t('sections.latest')}
        </h2>
        {page && page.items.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {page.items.map((p) => (
              <ProductCard key={p.id} product={p} locale={locale} currency={t('products.currency')} stockLabel={t('products.leftInStock')} />
            ))}
          </div>
        ) : (
          <p className="text-souk-ink/60">{t('products.empty')}</p>
        )}
      </section>

      <section className="max-w-6xl mx-auto px-4 pt-20 pb-4">
        <h2 className="text-3xl font-extrabold mb-10 flex items-center gap-4">
          <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
          {t('sections.why')}
        </h2>
        <div className="grid sm:grid-cols-3 gap-6">
          {whyKeys.map((key) => (
            <div
              key={key}
              className="bg-white rounded-3xl ring-1 ring-souk-sand/70 p-8 space-y-3 hover:shadow-[0_16px_40px_-12px_rgba(13,92,77,0.2)] hover:-translate-y-1 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-2xl bg-souk-emerald/10 text-souk-emerald flex items-center justify-center" aria-hidden="true">
                {key === 'escrow' && (
                  <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3 L20 7 V12 C20 17 16 20 12 21 C8 20 4 17 4 12 V7 Z" />
                    <path d="M9 12 L11 14 L15 10" />
                  </svg>
                )}
                {key === 'local' && (
                  <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 10 L12 4 L20 10 M6 10 V20 H18 V10 M10 20 V14 H14 V20" />
                  </svg>
                )}
                {key === 'delivery' && (
                  <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 7 H14 V17 H3 Z M14 10 H18 L21 13 V17 H14 M7 20 A2 2 0 1 0 7 16 A2 2 0 0 0 7 20 M17 20 A2 2 0 1 0 17 16 A2 2 0 0 0 17 20" />
                  </svg>
                )}
              </div>
              <h3 className="font-extrabold text-xl">{t(`why.${key}.title`)}</h3>
              <p className="text-souk-ink/70 leading-relaxed">{t(`why.${key}.body`)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
