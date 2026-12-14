import {getTranslations} from 'next-intl/server';
import {Link} from '../../../i18n/navigation';
import {api} from '../../../lib/api';
import ProductCard from '../../../components/ProductCard';
import EmptyState from '../../../components/EmptyState';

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
  const linkFor = (selectedCategory: string, nextPage?: number) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (selectedCategory) params.set('category', selectedCategory);
    if (nextPage !== undefined) params.set('page', String(nextPage));
    const query = params.toString();
    return query ? `/products?${query}` : '/products';
  };
  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
      <form className="flex gap-3" action={`/${locale}/products`}>
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder={t('products.search')}
          className="flex-1 rounded-full ring-1 ring-souk-sand bg-white px-6 py-3.5 focus:outline-none focus:ring-2 focus:ring-souk-emerald transition-shadow"
        />
        {category && <input type="hidden" name="category" value={category} />}
        <button type="submit" className="bg-souk-emerald text-souk-ivory font-bold rounded-full px-7 py-3.5 hover:bg-souk-emerald-deep active:scale-95 transition-all duration-200">
          {t('products.search')}
        </button>
      </form>

      {categories && (
        <div className="flex flex-wrap gap-2">
          <Link
            href={linkFor('')}
            className={`rounded-full px-5 py-2 text-sm font-bold ring-1 transition-all duration-200 ${!category ? 'bg-souk-emerald text-souk-ivory ring-souk-emerald shadow-md' : 'bg-white ring-souk-sand hover:ring-souk-emerald hover:text-souk-emerald'}`}
          >
            {t('products.all')}
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={linkFor(c.slug)}
              className={`rounded-full px-5 py-2 text-sm font-bold ring-1 transition-all duration-200 ${category === c.slug ? 'bg-souk-emerald text-souk-ivory ring-souk-emerald shadow-md' : 'bg-white ring-souk-sand hover:ring-souk-emerald hover:text-souk-emerald'}`}
            >
              {locale === 'ar' ? c.nameAr : c.nameEn}
            </Link>
          ))}
        </div>
      )}

      {data && data.items.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {data.items.map((p) => (
            <ProductCard key={p.id} product={p} locale={locale} currency={t('products.currency')} stockLabel={t('products.leftInStock')} />
          ))}
        </div>
      ) : (
        <EmptyState title={t('empty.products')} hint={t('empty.productsHint')} />
      )}

      {totalPages > 1 && (
        <nav className="flex justify-center gap-2 pt-6">
          {Array.from({length: totalPages}, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={linkFor(category, p)}
              className={`w-11 h-11 rounded-full flex items-center justify-center font-extrabold ring-1 transition-all duration-200 ${p === currentPage ? 'bg-souk-emerald text-souk-ivory ring-souk-emerald shadow-md' : 'bg-white ring-souk-sand hover:ring-souk-emerald'}`}
            >
              {new Intl.NumberFormat(locale === 'ar' ? 'ar-SY' : 'en-US').format(p)}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
