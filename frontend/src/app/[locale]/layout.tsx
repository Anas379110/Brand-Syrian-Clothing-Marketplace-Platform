import type {Metadata} from 'next';
import {Suspense} from 'react';
import {Cairo} from 'next/font/google';
import {NextIntlClientProvider} from 'next-intl';
import {getMessages, getTranslations} from 'next-intl/server';
import {Link} from '../../i18n/navigation';
import LocaleSwitcher from '../../components/LocaleSwitcher';
import {currentUser} from '../../lib/session';
import '../globals.css';

const cairo = Cairo({subsets: ['arabic', 'latin'], variable: '--font-cairo'});

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const title = `${t('brand')} — ${t('tagline')}`;
  return {title, description: t('tagline'), openGraph: {title, type: 'website', images: [{url: '/og.png', width: 1200, height: 630}]}, twitter: {card: 'summary_large_image', images: ['/og.png']}, metadataBase: new URL('https://brand-web-kznq.onrender.com')};
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  const messages = await getMessages();
  const t = await getTranslations({locale});
  const user = await currentUser();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  return (
    <html lang={locale} dir={dir}>
      <body className={`${cairo.variable} font-souk min-h-screen flex flex-col antialiased`}>
        <NextIntlClientProvider messages={messages}>
          <header className="bg-souk-emerald text-souk-ivory sticky top-0 z-40 shadow-[0_2px_20px_rgba(8,66,56,0.35)]">
            <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
              <Link href="/" className="flex items-baseline gap-3 group">
                <span className="text-2xl font-extrabold tracking-tight group-hover:text-souk-sand transition-colors">{t('brand')}</span>
                <span className="text-sm text-souk-sand hidden sm:inline font-semibold">{t('tagline')}</span>
              </Link>
              <nav className="flex items-center gap-3 sm:gap-6 text-sm font-bold">
                <Link href="/" className="hover:text-souk-sand transition-colors">{t('nav.home')}</Link>
                <Link href="/products" className="hover:text-souk-sand transition-colors">{t('nav.products')}</Link>
                {user?.role === 'ADMIN' && (
                  <Link href="/admin" className="hover:text-souk-sand transition-colors">
                    {t('nav.admin')}
                  </Link>
                )}
                {user?.role === 'VENDOR' && (
                  <Link href="/dashboard" className="hover:text-souk-sand transition-colors">
                    {t('nav.dashboard')}
                  </Link>
                )}
                <Suspense fallback={null}>
                  <LocaleSwitcher />
                </Suspense>
                {user ? (
                  <Link
                    href="/orders"
                    className="bg-souk-ivory text-souk-emerald-deep rounded-full px-5 py-2 hover:bg-souk-sand active:scale-95 transition-all"
                  >
                    {t('nav.orders')}
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="bg-souk-ivory text-souk-emerald-deep rounded-full px-5 py-2 hover:bg-souk-sand active:scale-95 transition-all"
                  >
                    {t('nav.login')}
                  </Link>
                )}
              </nav>
            </div>
          </header>
          <main className="flex-1">{children}</main>
          <footer className="bg-souk-emerald-deep text-souk-ivory mt-24">
            <div className="max-w-6xl mx-auto px-4 py-14 grid gap-10 sm:grid-cols-3">
              <div className="space-y-4">
                <p className="text-2xl font-extrabold">{t('brand')}</p>
                <p className="text-souk-sand leading-relaxed">{t('footer.aboutText')}</p>
              </div>
              <div className="space-y-4">
                <p className="font-extrabold text-lg">{t('footer.columns.shop')}</p>
                <ul className="space-y-2.5 text-souk-sand font-semibold">
                  <li><Link href="/products" className="hover:text-souk-ivory transition-colors">{t('footer.links.products')}</Link></li>
                  <li><Link href="/products" className="hover:text-souk-ivory transition-colors">{t('footer.links.categories')}</Link></li>
                  <li><Link href="/products" className="hover:text-souk-ivory transition-colors">{t('footer.links.stores')}</Link></li>
                </ul>
              </div>
              <div className="space-y-4">
                <p className="font-extrabold text-lg">{t('footer.columns.about')}</p>
                <p className="text-souk-sand leading-relaxed">{t('footer.note')}</p>
              </div>
            </div>
            <div className="border-t border-souk-ivory/10">
              <div className="max-w-6xl mx-auto px-4 py-5 text-center text-sm text-souk-sand font-semibold">
                {t('footer.rights')}
              </div>
            </div>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
