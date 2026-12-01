import {getTranslations} from 'next-intl/server';
import {redirect} from 'next/navigation';
import VendorActions, {type VendorAction} from '../../../../components/VendorActions';
import {currentUser, sessionToken} from '../../../../lib/session';
import {adminApi} from '../../../../lib/admin';

export const dynamic = 'force-dynamic';

const STATUS_STYLES: Record<string, string> = {
  APPROVED: 'bg-souk-emerald/10 text-souk-emerald',
  PENDING: 'bg-souk-amber/15 text-souk-amber',
  SUSPENDED: 'bg-souk-ink/10 text-souk-ink/60',
};

export default async function AdminVendorsPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  if (!user) redirect(`/${locale}/login?next=/admin/vendors`);
  if (user.role !== 'ADMIN') redirect(`/${locale}`);
  const token = (await sessionToken())!;
  const vendors = (await adminApi.vendors(token)) ?? [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
      <h1 className="text-3xl font-extrabold flex items-center gap-4">
        <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
        {t('admin.vendors.title')}
      </h1>
      <div className="space-y-4">
        {vendors.map((v) => {
          const actions: VendorAction[] = [];
          if (v.status !== 'APPROVED') actions.push({href: `/api/admin/vendors/${v.id}/approve`, label: t('admin.vendors.approve'), kind: 'primary'});
          if (v.status === 'APPROVED') actions.push({href: `/api/admin/vendors/${v.id}/suspend`, label: t('admin.vendors.suspend'), kind: 'ghost'});
          return (
            <div key={v.id} className="bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 flex flex-wrap items-center gap-6 justify-between">
              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="font-extrabold text-lg truncate">{v.storeName}</h2>
                  <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${STATUS_STYLES[v.status] ?? ''}`}>
                    {t(`dashboard.vendorStatus.${v.status}`)}
                  </span>
                </div>
                {v.bio && <p className="text-souk-ink/50 font-semibold text-sm">{v.bio}</p>}
              </div>
              <VendorActions actions={actions} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
