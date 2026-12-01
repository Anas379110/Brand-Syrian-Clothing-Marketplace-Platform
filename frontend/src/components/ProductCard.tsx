import {Link} from '../i18n/navigation';
import {formatPrice, type Product} from '../lib/api';
import ProductArt, {artKind} from './ProductArt';

export default function ProductCard({
  product,
  locale,
  currency,
  stockLabel,
}: {
  product: Product;
  locale: string;
  currency: string;
  stockLabel: string;
}) {
  const title = locale === 'ar' ? product.titleAr : product.titleEn;
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group bg-white rounded-3xl overflow-hidden ring-1 ring-souk-sand/70 shadow-[0_1px_3px_rgba(28,36,34,0.06)] hover:shadow-[0_16px_40px_-12px_rgba(13,92,77,0.25)] hover:-translate-y-1 transition-all duration-300"
    >
      <div className="aspect-[4/3] overflow-hidden">
        <ProductArt
          slug={product.slug}
          kind={artKind(product.category?.slug)}
          title={title}
          className="w-full h-full group-hover:scale-105 transition-transform duration-500"
        />
      </div>
      <div className="p-5 space-y-3">
        <h3 className="font-bold text-lg leading-snug group-hover:text-souk-emerald transition-colors line-clamp-2">{title}</h3>
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-souk-emerald font-extrabold text-xl">{formatPrice(product.priceCents, locale)}</span>
            <span className="text-xs text-souk-ink/50 font-semibold">{currency}</span>
          </div>
          {product.stock > 0 && product.stock <= 10 && (
            <span className="text-[11px] font-bold text-souk-amber bg-souk-amber/10 rounded-full px-2.5 py-1">
              {new Intl.NumberFormat(locale === 'ar' ? 'ar-SY' : 'en-US').format(product.stock)} {stockLabel}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
