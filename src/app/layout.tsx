import type { Metadata } from "next";
import { Archivo, Caveat, Inter_Tight } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: "variable",
  style: ["normal"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: "variable",
});

const inter = Inter_Tight({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: "variable",
  style: ["normal"],
});

export const metadata: Metadata = {
  title: "AidRelay: From WhatsApp chaos to a prioritized aid map",
  description:
    "AidRelay turns flood WhatsApp chats into redacted, deduplicated, prioritized aid requests for local volunteer posts. Built for Cosmo Hacks 2026.",
  openGraph: {
    title: "AidRelay: From WhatsApp chaos to a prioritized aid map",
    description:
      "Paste a flood WhatsApp chat. Get a prioritized, deduplicated aid map for your volunteer post — with PII redacted in your browser.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${inter.variable} ${caveat.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-paper text-ink">{children}</body>
    </html>
  );
}
