import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import { DEFAULT_DESCRIPTION, SITE_NAME } from "@/lib/seo";

const montserrat = Montserrat({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Chaque page donne son propre titre ; le modèle ajoute le nom du site.
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: DEFAULT_DESCRIPTION,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={montserrat.className} suppressHydrationWarning>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
