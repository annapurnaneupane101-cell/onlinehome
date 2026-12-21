import { Outfit, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import Provider from "./Provider.tsx";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import { LocationProvider } from "@/contexts/LocationContext";
import { LocaleProvider } from "@/contexts/LocaleContext";
import { TextScaleProvider } from "@/contexts/TextScaleContext";
import { getServerLocale } from "@/lib/locale-server";
import { isJobSewaDomainRequest } from "@/lib/jobsewa/routes-server";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export { metadata } from "./metadata";

export default async function RootLayout({ children }) {
  const [locale, isJobSewaDomain] = await Promise.all([
    getServerLocale(),
    isJobSewaDomainRequest(),
  ]);

  return (
    <html
      lang={locale}
      data-text-scale="normal"
      suppressHydrationWarning
      className={`${outfit.variable} ${notoDevanagari.variable}`}
    >
      <head>
        <link
          rel="preconnect"
          href="https://edprxvdtxhpeoxztcmon.supabase.co"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://edprxvdtxhpeoxztcmon.supabase.co" />
      </head>
      <body
        suppressHydrationWarning
        className={`${outfit.className} ${locale === "ne" ? notoDevanagari.className : ""}`}
      >
        <TextScaleProvider>
          <LocaleProvider initialLocale={locale}>
            <AuthProvider>
              <LocationProvider>
                <Provider initialIsJobSewaDomain={isJobSewaDomain}>
                  <Toaster position="top-right" richColors />
                  {children}
                </Provider>
              </LocationProvider>
            </AuthProvider>
          </LocaleProvider>
        </TextScaleProvider>
      </body>
    </html>
  );
}
