import {Link} from '../i18n/navigation';
import ProductArt, {artKind} from './ProductArt';

export interface StoreSummary {
  id: string;
  storeName: string;
  slug: string;
  bio: string | null;
  _count: {products: number};
  sampleCategory?: string;
}

export default function VendorCard({
  store,
  locale,
  productsLabel,
  visitLabel,
}: {
  store: StoreSummary;
  locale: string;
  productsLabel: string;
  visitLabel: string;
}) {
  return (
    <Link
      href={`/products?vendor=${store.slug}`}
      className="group bg-white rounded-3xl ring-1 ring-souk-sand/70 overflow-hidden shadow-[0_1px_3px_rgba(28,36,34,0.06)] hover:shadow-[0_16px_40px_-12px_rgba(13,92,77,0.25)] hover:-translate-y-1 transition-all duration-300"
    >
      <div className="h-28 overflow-hidden relative">
        <ProductArt
          slug={store.slug}
          kind={artKind(store.sampleCategory)}
          title={store.storeName}
          className="w-full h-full group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-souk-emerald-deep/30 to-transparent" aria-hidden="true" />
      </div>
      <div className="p-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-souk-emerald text-souk-ivory flex items-center justify-center font-extrabold text-lg shrink-0">
          {store.storeName.slice(0, 1)}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-extrabold truncate group-hover:text-souk-emerald transition-colors">{store.storeName}</h3>
          <p className="text-sm text-souk-ink/60 font-semibold">
            {new Intl.NumberFormat(locale === 'ar' ? 'ar-SY' : 'en-US').format(store._count.products)} {productsLabel}
          </p>
        </div>
        <span className="text-sm font-bold text-souk-emerald opacity-0 group-hover:opacity-100 transition-opacity">
          {visitLabel}
        </span>
      </div>
    </Link>
  );
}
