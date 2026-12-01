import {getTranslations} from 'next-intl/server';
import {redirect} from 'next/navigation';
import CategoryForm from '../../../../components/CategoryForm';
import EmptyState from '../../../../components/EmptyState';
import {currentUser} from '../../../../lib/session';
import {api} from '../../../../lib/api';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  if (!user) redirect(`/${locale}/login?next=/admin/categories`);
  if (user.role !== 'ADMIN') redirect(`/${locale}`);
  const categories = (await api.categories()) ?? [];

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8">
      <h1 className="text-3xl font-extrabold flex items-center gap-4">
        <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
        {t('admin.categories.title')}
      </h1>
      <CategoryForm
        labels={{
          slug: t('admin.categories.slug'),
          nameAr: t('admin.categories.nameAr'),
          nameEn: t('admin.categories.nameEn'),
          submit: t('admin.categories.submit'),
          error: t('admin.categories.error'),
        }}
      />
      {categories.length === 0 ? (
        <EmptyState title={t('admin.categories.empty')} hint="" />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {categories.map((c) => (
            <div key={c.id} className="bg-white rounded-3xl ring-1 ring-souk-sand/70 p-6 space-y-1">
              <p className="font-extrabold text-lg">{locale === 'ar' ? c.nameAr : c.nameEn}</p>
              <p className="text-souk-ink/40 text-sm font-semibold" dir="ltr">{c.slug}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
