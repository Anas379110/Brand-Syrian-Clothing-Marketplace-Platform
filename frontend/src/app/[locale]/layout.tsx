import type {Metadata} from 'next';
import {Cairo} from 'next/font/google';
import {NextIntlClientProvider} from 'next-intl';
import {getMessages, getTranslations} from 'next-intl/server';
import {Link} from '../../i18n/navigation';
import '../globals.css';

const cairo = Cairo({subsets: ['arabic', 'latin'], variable: '--font-cairo'});

export const metadata: Metadata = {title: 'براند — سوق الملابس السوري'};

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
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  return (
    <html lang={locale} dir={dir}>
      <body className={`${cairo.variable} font-souk min-h-screen flex flex-col`}>
        <NextIntlClientProvider messages={messages}>
          <div className="bg-souk-amber text-souk-ink text-center text-sm py-1.5 font-semibold">
            {t('demoBanner')}
          </div>
          <header className="bg-souk-emerald text-souk-ivory">
            <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
              <Link href="/" className="flex items-baseline gap-3">
                <span className="text-2xl font-extrabold tracking-tight">{t('brand')}</span>
                <span className="text-sm text-souk-sand hidden sm:inline">{t('tagline')}</span>
              </Link>
              <nav className="flex items-center gap-5 text-sm font-semibold">
                <Link href="/" className="hover:text-souk-sand transition-colors">{t('nav.home')}</Link>
                <Link href="/products" className="hover:text-souk-sand transition-colors">{t('nav.products')}</Link>
                <Link href="/login" className="bg-souk-ivory text-souk-emerald-deep rounded-full px-4 py-1.5 hover:bg-souk-sand transition-colors">
                  {t('nav.login')}
                </Link>
              </nav>
            </div>
          </header>
          <main className="flex-1">{children}</main>
          <footer className="bg-souk-emerald-deep text-souk-ivory mt-16">
            <div className="max-w-6xl mx-auto px-4 py-8 text-center space-y-2">
              <p className="font-bold">{t('footer.rights')}</p>
              <p className="text-sm text-souk-sand">{t('footer.note')}</p>
            </div>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
