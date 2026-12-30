import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/layout/Sidebar";
import BottomNavbar from "@/components/layout/BottomNavbar";
import BackNavigationHandler from "@/components/layout/BackNavigationHandler";
import LayoutWrapper from "@/components/layout/LayoutWrapper";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { SettingsProvider } from "@/lib/settingsContext";
import ClientLayout from "@/components/layout/ClientLayout";
import AppShell from "@/components/AppShell";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "Finora: Personal Finance Tracker",
  description: "Manage your money, simply. Track income, expenses, and categories easily.",
  manifest: "/manifest.json",
  icons: {
    icon: "/finora_bg.png",
    shortcut: "/finora_bg.png",
    apple: "/finora_bg.png",
  },
  appleWebApp: {
    capable: true,
    title: "Finora: Personal Finance Tracker",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f5f9" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const theme = localStorage.getItem('finora_theme') || 'system';
                const isDark =
                  theme === 'dark' ||
                  (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

                document.documentElement.classList.toggle("dark", isDark);

                const color = isDark ? '#020617' : '#f1f5f9';
                const applyThemeColor = () => {
                  document
                    .querySelectorAll('meta[name="theme-color"]')
                    .forEach((m) => m.setAttribute('content', color));
                };
                applyThemeColor();
                document.addEventListener('DOMContentLoaded', applyThemeColor);
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className={`${poppins.className} min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex`}>
        <AuthProvider>
          <SettingsProvider>
            <AppShell>
              <ClientLayout>
                <BackNavigationHandler />
                <Sidebar />
                <LayoutWrapper>
                  {children}
                </LayoutWrapper>
                <BottomNavbar />
              </ClientLayout>
            </AppShell>
          </SettingsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
