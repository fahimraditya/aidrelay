import type { Metadata } from "next";
import { Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "AidRelay — From WhatsApp chaos to a prioritized aid map",
  description:
    "AidRelay turns flood WhatsApp chats into redacted, deduplicated, prioritized aid requests for local volunteer posts. Built for Cosmo Hacks 2026.",
  openGraph: {
    title: "AidRelay — From WhatsApp chaos to a prioritized aid map",
    description:
      "Paste a flood WhatsApp chat. Get a prioritized, deduplicated aid map for your volunteer post — with PII redacted in your browser.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${instrument.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-cream text-ink">{children}</body>
    </html>
  );
}
