import {getTranslations} from 'next-intl/server';
import {Link} from '../../../i18n/navigation';
import EmptyState from '../../../components/EmptyState';
import {API_BASE, currentUser, sessionToken} from '../../../lib/session';
import {formatPrice} from '../../../lib/api';

export const dynamic = 'force-dynamic';

interface OrderItemRow {
  id: string;
  quantity: number;
  unitPriceCents: number;
  productId: string;
}
interface OrderRow {
  id: string;
  status: string;
  totalCents: number;
  currency: string;
  createdAt: string;
  items: OrderItemRow[];
  payment: {status: string; method: string} | null;
}

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-souk-amber/15 text-souk-amber',
  CONFIRMED: 'bg-souk-emerald/10 text-souk-emerald',
  SHIPPED: 'bg-souk-emerald/10 text-souk-emerald',
  DELIVERED: 'bg-souk-emerald text-souk-ivory',
  DISPUTED: 'bg-souk-amber text-souk-ivory',
  CANCELLED: 'bg-souk-ink/10 text-souk-ink/60',
  REFUNDED: 'bg-souk-ink/10 text-souk-ink/60',
};

export default async function OrdersPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-6">
        <h1 className="text-3xl font-extrabold">{t('orders.title')}</h1>
        <p className="text-souk-ink/60 font-semibold">{t('orders.signInPrompt')}</p>
        <Link
          href="/login?next=/orders"
          className="inline-block bg-souk-emerald text-souk-ivory font-extrabold rounded-full px-8 py-3.5 hover:bg-souk-emerald-deep active:scale-95 transition-all"
        >
          {t('nav.login')}
        </Link>
      </div>
    );
  }
  const token = await sessionToken();
  const orders: OrderRow[] = await fetch(`${API_BASE}/orders`, {headers: {authorization: `Bearer ${token}`}, cache: 'no-store'})
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => []);
  const num = (n: number) => new Intl.NumberFormat(locale === 'ar' ? 'ar-SY' : 'en-US').format(n);
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8">
      <h1 className="text-3xl font-extrabold flex items-center gap-4">
        <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
        {t('orders.title')}
      </h1>
      {orders.length === 0 ? (
        <EmptyState title={t('orders.empty')} hint={t('orders.emptyHint')} />
      ) : (
        <ul className="space-y-5">
          {orders.map((order) => (
            <li
              key={order.id}
              className="bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 shadow-[0_1px_3px_rgba(28,36,34,0.06)] hover:shadow-[0_12px_30px_-12px_rgba(13,92,77,0.2)] transition-shadow"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-extrabold">
                    {t('orders.order')} <span className="text-souk-ink/50 text-sm font-bold" dir="ltr">#{order.id.slice(0, 8)}</span>
                  </p>
                  <p className="text-sm text-souk-ink/60 font-semibold">
                    {new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SY' : 'en-US', {dateStyle: 'long'}).format(new Date(order.createdAt))}
                    {' — '}
                    {num(order.items.reduce((sum, i) => sum + i.quantity, 0))} {t('orders.items')}
                  </p>
                </div>
                <span className={`rounded-full px-4 py-1.5 text-sm font-extrabold ${STATUS_STYLES[order.status] ?? 'bg-souk-sand text-souk-ink'}`}>
                  {t(`orders.status.${order.status}`)}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 mt-5 pt-5 border-t border-souk-sand/60">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-bold text-souk-ink/50">{t('orders.total')}</span>
                  <span className="text-souk-emerald font-extrabold text-xl">{formatPrice(order.totalCents, locale)}</span>
                  <span className="text-xs text-souk-ink/50 font-semibold">{t('products.currency')}</span>
                </div>
                {order.payment && (
                  <p className="text-sm font-bold text-souk-ink/60 flex items-center gap-2">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 text-souk-emerald" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 3 L20 7 V12 C20 17 16 20 12 21 C8 20 4 17 4 12 V7 Z" />
                    </svg>
                    {t('orders.escrow')} <span className="text-souk-emerald">{t(`orders.escrowStatus.${order.payment.status}`)}</span>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
