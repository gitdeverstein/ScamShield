import Script from "next/script";
import Header from "@/components/Header";
import SiteFooter from "@/components/SiteFooter";
import { AuthProvider } from "@/lib/auth";
import { LanguageProvider } from "@/lib/i18n";
import "./globals.css";

// The tab title and description are rendered by LanguageProvider, so that
// they follow the selected language (no static `metadata` export here).
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // French by default; LanguageProvider updates `lang` after loading.
    // theme.js may set data-theme before hydration, hence suppressHydrationWarning.
    <html lang="fr" suppressHydrationWarning>
      <body>
        <Script src="/theme.js" strategy="beforeInteractive" />
        <LanguageProvider>
          <AuthProvider>
            <Header />
            <main className="container">{children}</main>
            <SiteFooter />
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
