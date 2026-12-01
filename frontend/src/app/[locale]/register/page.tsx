import {getTranslations} from 'next-intl/server';
import {Suspense} from 'react';
import AuthForm from '../../../components/AuthForm';

export const dynamic = 'force-dynamic';

export default async function RegisterPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  const t = await getTranslations({locale});
  return (
    <div className="max-w-6xl mx-auto px-4 py-16 flex justify-center">
      <Suspense>
        <AuthForm
          locale={locale}
          mode="register"
          labels={{
            title: t('auth.register.title'),
            subtitle: t('auth.register.subtitle'),
            submit: t('auth.register.submit'),
            switchPrompt: t('auth.register.haveAccount'),
            switchAction: t('auth.register.signIn'),
            email: t('auth.fields.email'),
            password: t('auth.fields.password'),
            displayName: t('auth.fields.displayName'),
            errors: {invalid: t('auth.errors.invalid'), conflict: t('auth.errors.conflict'), generic: t('auth.errors.generic')},
            demo: {title: t('auth.demo.title'), hint: t('auth.demo.hint'), accounts: []},
          }}
        />
      </Suspense>
    </div>
  );
}
