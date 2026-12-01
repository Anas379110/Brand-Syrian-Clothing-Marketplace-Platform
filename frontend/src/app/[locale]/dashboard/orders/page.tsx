import {getTranslations} from 'next-intl/server';
import {redirect} from 'next/navigation';
import EmptyState from '../../../../components/EmptyState';
import VendorActions, {type VendorAction} from '../../../../components/VendorActions';
import {currentUser, sessionToken} from '../../../../lib/session';
import {vendorApi} from '../../../../lib/vendor';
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

export default async function VendorOrdersPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  if (!user) redirect(`/${locale}/login?next=/dashboard/orders`);
  const token = (await sessionToken())!;
  const orders = (await vendorApi.orders(token)) ?? [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
      <h1 className="text-3xl font-extrabold flex items-center gap-4">
        <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
        {t('dashboard.orders.title')}
      </h1>

      {orders.length === 0 ? (
        <EmptyState title={t('dashboard.orders.empty')} hint={t('dashboard.orders.emptyHint')} />
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const vendorShare = o.items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
            const actions: VendorAction[] = [];
            if (o.status === 'PENDING') actions.push({href: `/api/vendor/orders/${o.id}/confirm`, label: t('dashboard.orders.confirm'), kind: 'primary'});
            if (o.status === 'CONFIRMED') actions.push({href: `/api/vendor/orders/${o.id}/ship`, label: t('dashboard.orders.ship'), kind: 'primary'});
            const date = new Date(o.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-SY' : 'en-US', {day: 'numeric', month: 'long'});
            return (
              <div key={o.id} className="bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 flex flex-wrap items-center gap-6 justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-extrabold">{t('orders.order')} #{o.id.slice(0, 8)}</span>
                    <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${STATUS_STYLES[o.status] ?? ''}`}>
                      {t(`orders.status.${o.status}`)}
                    </span>
                    <span className="text-souk-ink/40 text-sm font-semibold">{date}</span>
                  </div>
                  <p className="text-souk-ink/50 font-semibold text-sm">
                    {t('dashboard.orders.buyer')}: {o.addressJson?.fullName ?? '—'} · {o.addressJson?.city ?? '—'} · {t('orders.items')}: {o.items.reduce((s, i) => s + i.quantity, 0)} · {formatPrice(vendorShare, locale)} {t('products.currency')}
                  </p>
                </div>
                {actions.length > 0 && <VendorActions actions={actions} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
