import {getTranslations} from 'next-intl/server';
import {redirect} from 'next/navigation';
import ProductForm from '../../../../../components/ProductForm';
import {currentUser} from '../../../../../lib/session';
import {api} from '../../../../../lib/api';

export const dynamic = 'force-dynamic';

export default async function NewProductPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const user = await currentUser();
  if (!user) redirect(`/${locale}/login?next=/dashboard/products/new`);
  const categories = ((await api.categories()) ?? []).map((c) => ({
    id: c.id,
    name: locale === 'ar' ? c.nameAr : c.nameEn,
  }));

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <h1 className="text-3xl font-extrabold flex items-center gap-4">
        <span className="w-1.5 h-8 bg-souk-amber rounded-full" aria-hidden="true" />
        {t('dashboard.form.title')}
      </h1>
      <ProductForm
        locale={locale}
        categories={categories}
        labels={{
          category: t('dashboard.form.category'),
          chooseCategory: t('dashboard.form.chooseCategory'),
          titleAr: t('dashboard.form.titleAr'),
          titleEn: t('dashboard.form.titleEn'),
          descAr: t('dashboard.form.descAr'),
          descEn: t('dashboard.form.descEn'),
          price: t('dashboard.form.price'),
          stock: t('dashboard.form.stock'),
          submit: t('dashboard.form.submit'),
          error: t('dashboard.form.error'),
        }}
      />
    </div>
  );
}
