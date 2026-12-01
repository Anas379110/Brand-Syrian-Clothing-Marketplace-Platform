import {getTranslations} from 'next-intl/server';
import {Link} from '../../../i18n/navigation';
import {redirect} from 'next/navigation';
import {currentUser, sessionToken} from '../../../lib/session';
import {adminApi} from '../../../lib/admin';

export const dynamic = 'force-dynamic';

export default async function AdminPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  if (!user) redirect(`/${locale}/login?next=/admin`);
  if (user.role !== 'ADMIN') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-6">
        <h1 className="text-3xl font-extrabold">{t('admin.title')}</h1>
        <p className="text-souk-ink/60 font-semibold">{t('admin.adminsOnly')}</p>
      </div>
    );
  }
  const token = (await sessionToken())!;
  const [vendors, orders, disputed] = await Promise.all([
    adminApi.vendors(token),
    adminApi.orders(token),
    adminApi.orders(token, 'DISPUTED'),
  ]);
  const pending = (vendors ?? []).filter((v) => v.status === 'PENDING').length;

  const stat = 'bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 space-y-1';
  const cta = 'bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 font-extrabold text-lg hover:ring-souk-amber hover:-translate-y-0.5 transition-all flex items-center justify-between group';

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold flex items-center gap-4">
          <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
          {t('admin.title')}
        </h1>
        <p className="text-souk-ink/50 font-semibold mt-2">{t('admin.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={stat}>
          <p className="text-3xl font-extrabold text-souk-amber">{pending}</p>
          <p className="font-bold text-souk-ink/60">{t('admin.statsPendingVendors')}</p>
        </div>
        <div className={stat}>
          <p className="text-3xl font-extrabold text-souk-amber">{(disputed ?? []).length}</p>
          <p className="font-bold text-souk-ink/60">{t('admin.statsDisputes')}</p>
        </div>
        <div className={stat}>
          <p className="text-3xl font-extrabold text-souk-emerald">{(orders ?? []).length}</p>
          <p className="font-bold text-souk-ink/60">{t('admin.statsOrders')}</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Link href="/admin/vendors" className={cta}>
          {t('admin.vendorsCta')}
          <span className="text-souk-amber group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" aria-hidden="true">←</span>
        </Link>
        <Link href="/admin/orders" className={cta}>
          {t('admin.ordersCta')}
          <span className="text-souk-amber group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" aria-hidden="true">←</span>
        </Link>
        <Link href="/admin/categories" className={cta}>
          {t('admin.categoriesCta')}
          <span className="text-souk-amber group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" aria-hidden="true">←</span>
        </Link>
      </div>
    </div>
  );
}
