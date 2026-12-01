import {getTranslations} from 'next-intl/server';
import {redirect} from 'next/navigation';
import AdminDisputeActions from '../../../../components/AdminDisputeActions';
import EmptyState from '../../../../components/EmptyState';
import {currentUser, sessionToken} from '../../../../lib/session';
import {adminApi} from '../../../../lib/admin';
import {formatPrice} from '../../../../lib/api';

export const dynamic = 'force-dynamic';

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-souk-amber/15 text-souk-amber',
  CONFIRMED: 'bg-souk-emerald/10 text-souk-emerald',
  SHIPPED: 'bg-souk-emerald/10 text-souk-emerald',
  DELIVERED: 'bg-souk-emerald text-souk-ivory',
  DISPUTED: 'bg-souk-amber text-souk-ivory',
  CANCELLED: 'bg-souk-ink/10 text-souk-ink/60',
  REFUNDED: 'bg-souk-ink/10 text-souk-ink/60',
};

const ESCROW_STYLES: Record<string, string> = {
  HELD: 'bg-souk-amber/15 text-souk-amber',
  RELEASED: 'bg-souk-emerald/10 text-souk-emerald',
  REFUNDED: 'bg-souk-ink/10 text-souk-ink/60',
};

export default async function AdminOrdersPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  if (!user) redirect(`/${locale}/login?next=/admin/orders`);
  if (user.role !== 'ADMIN') redirect(`/${locale}`);
  const token = (await sessionToken())!;
  const orders = (await adminApi.orders(token)) ?? [];
  const sorted = [...orders].sort((a, b) => Number(b.status === 'DISPUTED') - Number(a.status === 'DISPUTED'));

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
      <h1 className="text-3xl font-extrabold flex items-center gap-4">
        <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
        {t('admin.orders.title')}
      </h1>
      {sorted.length === 0 ? (
        <EmptyState title={t('admin.orders.empty')} hint="" />
      ) : (
        <div className="space-y-4">
          {sorted.map((o) => {
            const date = new Date(o.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-SY' : 'en-US', {day: 'numeric', month: 'long'});
            return (
              <div
                key={o.id}
                className={`bg-white rounded-3xl p-6 flex flex-wrap items-center gap-6 justify-between ${
                  o.status === 'DISPUTED' ? 'ring-2 ring-souk-amber' : 'ring-1 ring-souk-sand/70'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-extrabold">{t('orders.order')} #{o.id.slice(0, 8)}</span>
                    <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${STATUS_STYLES[o.status] ?? ''}`}>
                      {t(`orders.status.${o.status}`)}
                    </span>
                    {o.payment && (
                      <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${ESCROW_STYLES[o.payment.status] ?? ''}`}>
                        {t('admin.orders.escrow')}: {t(`orders.escrowStatus.${o.payment.status}`)}
                      </span>
                    )}
                    <span className="text-souk-ink/40 text-sm font-semibold">{date}</span>
                  </div>
                  <p className="text-souk-ink/50 font-semibold text-sm">
                    {t('dashboard.orders.buyer')}: {o.addressJson?.fullName ?? '—'} · {o.addressJson?.city ?? '—'} · {formatPrice(o.totalCents, locale)} {t('products.currency')}
                  </p>
                </div>
                {o.status === 'DISPUTED' && (
                  <AdminDisputeActions
                    orderId={o.id}
                    labels={{
                      refund: t('admin.orders.refund'),
                      release: t('admin.orders.release'),
                      notePlaceholder: t('admin.orders.notePlaceholder'),
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
