import {getTranslations} from 'next-intl/server';
import {Suspense} from 'react';
import AuthForm from '../../../components/AuthForm';

export const dynamic = 'force-dynamic';

export default async function LoginPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  return (
    <div className="max-w-6xl mx-auto px-4 py-16 flex justify-center">
      <Suspense>
        <AuthForm
          locale={locale}
          mode="login"
          labels={{
            title: t('auth.login.title'),
            subtitle: t('auth.login.subtitle'),
            submit: t('auth.login.submit'),
            switchPrompt: t('auth.login.noAccount'),
            switchAction: t('auth.login.createOne'),
            email: t('auth.fields.email'),
            password: t('auth.fields.password'),
            displayName: t('auth.fields.displayName'),
            errors: {invalid: t('auth.errors.invalid'), conflict: t('auth.errors.conflict'), generic: t('auth.errors.generic')},
            demo: {
              title: t('auth.demo.title'),
              hint: t('auth.demo.hint'),
              accounts: [
                {label: t('auth.demo.buyer'), email: 'buyer@demo.brand.local'},
                {label: t('auth.demo.vendor1'), email: 'vendor-sham@demo.brand.local'},
                {label: t('auth.demo.vendor2'), email: 'vendor-sharq@demo.brand.local'},
              ],
            },
          }}
        />
      </Suspense>
    </div>
  );
}
