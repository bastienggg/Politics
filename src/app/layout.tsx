import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Gabarito } from "next/font/google";
import "./globals.css";

const gabarito = Gabarito({
  variable: "--font-gabarito",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["700", "800"],
});

export const metadata: Metadata = {
  title: { default: "Politics", template: "%s · Politics" },
  description: "Collectionne les figures politiques françaises, booster après booster.",
  applicationName: "Politics",
  appleWebApp: { capable: true, title: "Politics", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ece9f4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${gabarito.variable} ${barlowCondensed.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-papier">{children}</body>
    </html>
  );
}
