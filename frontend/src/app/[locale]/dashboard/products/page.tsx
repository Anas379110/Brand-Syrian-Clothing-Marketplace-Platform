import {getTranslations} from 'next-intl/server';
import {Link} from '../../../../i18n/navigation';
import {redirect} from 'next/navigation';
import EmptyState from '../../../../components/EmptyState';
import VendorActions, {type VendorAction} from '../../../../components/VendorActions';
import {currentUser, sessionToken} from '../../../../lib/session';
import {vendorApi} from '../../../../lib/vendor';
import {formatPrice} from '../../../../lib/api';

export const dynamic = 'force-dynamic';

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: 'bg-souk-emerald/10 text-souk-emerald',
  DRAFT: 'bg-souk-amber/15 text-souk-amber',
  ARCHIVED: 'bg-souk-ink/10 text-souk-ink/60',
};

export default async function VendorProductsPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  if (!user) redirect(`/${locale}/login?next=/dashboard/products`);
  const token = (await sessionToken())!;
  const products = (await vendorApi.products(token)) ?? [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <h1 className="text-3xl font-extrabold flex items-center gap-4">
          <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
          {t('dashboard.products.title')}
        </h1>
        <Link
          href="/dashboard/products/new"
          className="bg-souk-emerald text-souk-ivory font-extrabold rounded-full px-6 py-2.5 hover:bg-souk-emerald-deep active:scale-95 transition-all"
        >
          {t('dashboard.products.new')}
        </Link>
      </div>

      {products.length === 0 ? (
        <EmptyState title={t('dashboard.products.empty')} hint={t('dashboard.products.emptyHint')} />
      ) : (
        <div className="space-y-4">
          {products.map((p) => {
            const actions: VendorAction[] = [];
            if (p.status !== 'ACTIVE') actions.push({href: `/api/vendor/products/${p.id}/publish`, label: t('dashboard.products.publish'), kind: 'primary'});
            if (p.status === 'ACTIVE') actions.push({href: `/api/vendor/products/${p.id}/archive`, label: t('dashboard.products.archive'), kind: 'ghost'});
            return (
              <div key={p.id} className="bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 flex flex-wrap items-center gap-6 justify-between">
                <div className="space-y-2 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="font-extrabold text-lg truncate">{locale === 'ar' ? p.titleAr : p.titleEn}</h2>
                    <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${STATUS_STYLES[p.status] ?? ''}`}>
                      {t(`dashboard.products.status.${p.status}`)}
                    </span>
                  </div>
                  <p className="text-souk-ink/50 font-semibold text-sm">
                    {formatPrice(p.priceCents, locale)} {t('products.currency')} · {t('dashboard.products.stock')}: {p.stock}
                  </p>
                </div>
                <VendorActions actions={actions} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
