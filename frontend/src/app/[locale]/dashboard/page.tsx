import {getTranslations} from 'next-intl/server';
import {Link} from '../../../i18n/navigation';
import {redirect} from 'next/navigation';
import {currentUser, sessionToken} from '../../../lib/session';
import {vendorApi} from '../../../lib/vendor';

export const dynamic = 'force-dynamic';

const VENDOR_STATUS_STYLES: Record<string, string> = {
  APPROVED: 'bg-souk-emerald/10 text-souk-emerald',
  PENDING: 'bg-souk-amber/15 text-souk-amber',
  SUSPENDED: 'bg-souk-ink/10 text-souk-ink/60',
};

export default async function DashboardPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  if (!user) redirect(`/${locale}/login?next=/dashboard`);
  const token = (await sessionToken())!;
  const [profile, products, orders] = await Promise.all([
    vendorApi.profile(token),
    vendorApi.products(token),
    vendorApi.orders(token),
  ]);

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-6">
        <h1 className="text-3xl font-extrabold">{t('dashboard.title')}</h1>
        <p className="text-souk-ink/60 font-semibold">{t('dashboard.noStore')}</p>
        <p className="text-souk-ink/40 text-sm font-semibold">{t('dashboard.noStoreHint')}</p>
      </div>
    );
  }

  const live = (products ?? []).filter((p) => p.status === 'ACTIVE').length;
  const drafts = (products ?? []).filter((p) => p.status === 'DRAFT').length;
  const awaiting = (orders ?? []).filter((o) => o.status === 'PENDING').length;

  const stat = 'bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 space-y-1';
  const cta = 'bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 font-extrabold text-lg hover:ring-souk-amber hover:-translate-y-0.5 transition-all flex items-center justify-between group';

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold flex items-center gap-4">
            <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
            {profile.storeName}
          </h1>
          <p className="text-souk-ink/50 font-semibold mt-2">{t('dashboard.subtitle')}</p>
        </div>
        <span className={`rounded-full px-4 py-1.5 text-sm font-extrabold ${VENDOR_STATUS_STYLES[profile.status] ?? ''}`}>
          {t(`dashboard.vendorStatus.${profile.status}`)}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className={stat}>
          <p className="text-3xl font-extrabold text-souk-emerald">{(products ?? []).length}</p>
          <p className="font-bold text-souk-ink/60">{t('dashboard.statsProducts')}</p>
        </div>
        <div className={stat}>
          <p className="text-3xl font-extrabold text-souk-emerald">{live}</p>
          <p className="font-bold text-souk-ink/60">{t('dashboard.statsLive')}</p>
        </div>
        <div className={stat}>
          <p className="text-3xl font-extrabold text-souk-emerald">{drafts}</p>
          <p className="font-bold text-souk-ink/60">{t('dashboard.statsDraft')}</p>
        </div>
        <div className={stat}>
          <p className="text-3xl font-extrabold text-souk-amber">{awaiting}</p>
          <p className="font-bold text-souk-ink/60">{t('dashboard.statsAwaiting')}</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Link href="/dashboard/products" className={cta}>
          {t('dashboard.productsCta')}
          <span className="text-souk-amber group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" aria-hidden="true">←</span>
        </Link>
        <Link href="/dashboard/orders" className={cta}>
          {t('dashboard.ordersCta')}
          <span className="text-souk-amber group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" aria-hidden="true">←</span>
        </Link>
        <Link href="/dashboard/products/new" className={cta}>
          {t('dashboard.newCta')}
          <span className="text-souk-amber group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" aria-hidden="true">←</span>
        </Link>
      </div>
    </div>
  );
}
