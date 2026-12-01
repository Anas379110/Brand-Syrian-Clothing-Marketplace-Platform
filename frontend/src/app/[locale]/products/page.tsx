import {getTranslations} from 'next-intl/server';
import {Link} from '../../../i18n/navigation';
import {api, formatPrice} from '../../../lib/api';

export const dynamic = 'force-dynamic';

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{locale: string}>;
  searchParams: Promise<{q?: string; category?: string; page?: string}>;
}) {
  const {locale} = await params;
  const {q = '', category = '', page = '1'} = await searchParams;
  const t = await getTranslations({locale});
  const query = `?page=${encodeURIComponent(page)}&pageSize=12${q ? `&q=${encodeURIComponent(q)}` : ''}${category ? `&category=${encodeURIComponent(category)}` : ''}`;
  const [categories, data] = await Promise.all([api.categories(), api.products(query)]);
  const currentPage = data?.page ?? 1;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const linkFor = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    params.set('page', String(p));
    return `/products?${params.toString()}`;
  };
  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <form className="flex gap-3" action={`/${locale}/products`}>
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder={t('products.search')}
          className="flex-1 rounded-full border border-souk-sand bg-white px-5 py-3 focus:outline-none focus:border-souk-emerald"
        />
        {category && <input type="hidden" name="category" value={category} />}
        <button type="submit" className="bg-souk-emerald text-souk-ivory font-bold rounded-full px-6 py-3 hover:bg-souk-emerald-deep transition-colors">
          {t('products.search')}
        </button>
      </form>

      {categories && (
        <div className="flex flex-wrap gap-2">
          <Link
            href="/products"
            className={`rounded-full px-4 py-1.5 text-sm font-semibold border transition-colors ${!category ? 'bg-souk-emerald text-souk-ivory border-souk-emerald' : 'bg-white border-souk-sand hover:border-souk-emerald'}`}
          >
            {t('products.all')}
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/products?category=${c.slug}`}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold border transition-colors ${category === c.slug ? 'bg-souk-emerald text-souk-ivory border-souk-emerald' : 'bg-white border-souk-sand hover:border-souk-emerald'}`}
            >
              {locale === 'ar' ? c.nameAr : c.nameEn}
            </Link>
          ))}
        </div>
      )}

      {data && data.items.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {data.items.map((p) => (
            <Link
              key={p.id}
              href={`/products/${p.slug}`}
              className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow border border-souk-sand"
            >
              <div className="aspect-[4/3] bg-souk-sand flex items-center justify-center">
                <span className="text-5xl text-souk-emerald opacity-40 font-extrabold">{(locale === 'ar' ? p.titleAr : p.titleEn).slice(0, 2)}</span>
              </div>
              <div className="p-4 space-y-2">
                <h3 className="font-bold leading-snug group-hover:text-souk-emerald transition-colors">{locale === 'ar' ? p.titleAr : p.titleEn}</h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-souk-emerald font-extrabold text-lg">{formatPrice(p.priceCents, locale)}</span>
                  <span className="text-xs text-souk-ink/60">{t('products.currency')}</span>
                </div>
                <p className={`text-xs font-semibold ${p.stock > 0 ? 'text-souk-emerald' : 'text-souk-amber'}`}>
                  {p.stock > 0 ? t('products.stock') : t('products.outOfStock')}
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-center text-souk-ink/60 py-16">{t('products.empty')}</p>
      )}

      {totalPages > 1 && (
        <nav className="flex justify-center gap-2 pt-4">
          {Array.from({length: totalPages}, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={linkFor(p)}
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border transition-colors ${p === currentPage ? 'bg-souk-emerald text-souk-ivory border-souk-emerald' : 'bg-white border-souk-sand hover:border-souk-emerald'}`}
            >
              {p}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
