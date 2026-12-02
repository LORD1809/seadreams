import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";
import { googleAnalyticsBootstrap } from "./google-analytics";

const display = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
});
const sans = DM_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://seadreamsyachtsrental.com"),
  applicationName: "Sea Dreams Yachts",
  title: {
    default: "Private Yacht Rental Dubai | Sea Dreams",
    template: "%s | Sea Dreams Yachts",
  },
  description: "Choose a private 60-ft yacht or 38-ft boat from Dubai Harbour. Compare capacities, inclusions and rates, then request your preferred time.",
  creator: "Sea Dreams Leisure Yacht & Boat Rental",
  publisher: "Sea Dreams Leisure Yacht & Boat Rental",
  category: "travel",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_AE",
    siteName: "Sea Dreams Yachts",
    images: [{ url: "/yacht-exterior.webp", alt: "Sea Dreams 60-ft private yacht in Dubai" }],
    title: "Private Yacht Rental Dubai | Sea Dreams",
    description: "Compare our private 60-ft yacht for 12 guests and 38-ft boat for 10. Cruise or enquire about guided fishing from Dubai Harbour.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Private Yacht Rental Dubai | Sea Dreams",
    description: "Compare our private 60-ft yacht for 12 guests and 38-ft boat for 10. Cruise or enquire about guided fishing from Dubai Harbour.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-AE"><head><script id="sea-dreams-google-tag" dangerouslySetInnerHTML={{ __html: googleAnalyticsBootstrap }} /></head><body className={`${display.variable} ${sans.variable}`}>{children}</body></html>;
}
