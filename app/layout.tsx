import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Radarska Slika Padavin | RadarskaSlika.com — Slovenija",
  description:
    "Radarska slika padavin za Slovenijo. Animacija radarskih posnetkov, 7-dnevna napoved in vremenski podatki v realnem času.",
  keywords: "radarska slika, padavine, slovenija, vreme, radar, animacija, napoved",
  metadataBase: new URL("https://radarskaslika.com"),
  openGraph: {
    title: "Radarska Slika Padavin — Slovenija",
    description: "Radarska slika padavin za Slovenijo z animacijo radarskih posnetkov in vremensko napovedjo.",
    type: "website",
    url: "https://radarskaslika.com",
    siteName: "RadarskaSlika.com",
  },
  twitter: {
    card: "summary_large_image",
    title: "Radarska Slika Padavin — Slovenija",
    description: "Radarska slika padavin za Slovenijo z animacijo radarskih posnetkov.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="sl">
      <head>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
