import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { ArticleProvider } from "@/lib/article-context";
import MainLayout from "@/components/layout/MainLayout";
import { ToastProvider } from "@/components/ui/Toast";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BusinessCore — Plateforme fintech & finance",
    template: "%s | BusinessCore",
  },
  description:
    "BusinessCore est la plateforme éducative de référence sur la fintech et la finance : formations, décryptages, carrières, innovation et plus encore.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={`${inter.variable} ${poppins.variable}`}>
      <body className="min-h-dvh bg-background font-sans text-secondary antialiased">
        <ToastProvider>
          <AuthProvider>
            <ArticleProvider>
              <MainLayout>{children}</MainLayout>
            </ArticleProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}