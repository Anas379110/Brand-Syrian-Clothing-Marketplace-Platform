import {getTranslations} from 'next-intl/server';
import {redirect} from 'next/navigation';
import {api} from '../../../lib/api';
import {currentUser} from '../../../lib/session';
import CheckoutForm from '../../../components/CheckoutForm';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{locale: string}>;
  searchParams: Promise<{product?: string; qty?: string}>;
}) {
  const {locale} = await params;
  const {product: slug, qty = '1'} = await searchParams;
  const user = await currentUser();
  if (!user) redirect(`/${locale}/login?next=/checkout?product=${slug}&qty=${qty}`);
  const product = slug ? await api.productBySlug(slug) : null;
  if (!product) redirect(`/${locale}/products`);
  const quantity = Math.max(1, Math.min(product.stock, Number.parseInt(qty, 10) || 1));
  const t = await getTranslations({locale});
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-extrabold mb-10 flex items-center gap-4">
        <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
        {t('checkout.title')}
      </h1>
      <CheckoutForm
        locale={locale}
        product={{
          id: product.id,
          title: locale === 'ar' ? product.titleAr : product.titleEn,
          priceCents: product.priceCents,
          quantity,
        }}
        labels={{
          address: t('checkout.address'),
          fullName: t('checkout.fullName'),
          city: t('checkout.city'),
          street: t('checkout.street'),
          phone: t('checkout.phone'),
          payment: t('checkout.payment'),
          shamCash: t('checkout.shamCash'),
          cod: t('checkout.cod'),
          simulated: t('checkout.simulated'),
          placeOrder: t('checkout.placeOrder'),
          total: t('orders.total'),
          currency: t('products.currency'),
          error: t('auth.errors.generic'),
        }}
      />
    </div>
  );
}
