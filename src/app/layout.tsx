import type { Metadata } from "next";
import { Providers } from "./providers";
import "@/index.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: "NeuroFit AI - AI-Powered Health Intelligence",
  description: "Track your health metrics, activity, nutrition, and sleep with AI-powered insights. Your personal health intelligence platform.",
  authors: [{ name: "NeuroFit AI" }],
  keywords: ["health tracking", "fitness", "AI health", "nutrition", "sleep tracking", "health metrics", "wellness", "health dashboard"],
  robots: "index, follow",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "NeuroFit AI - AI-Powered Health Intelligence",
    description: "Track your health metrics, activity, nutrition, and sleep with AI-powered insights. Your personal health intelligence platform.",
    type: "website",
    siteName: "NeuroFit AI",
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: "NeuroFit AI - AI-Powered Health Intelligence",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "NeuroFit AI - AI-Powered Health Intelligence",
    description: "Track your health metrics, activity, nutrition, and sleep with AI-powered insights.",
    images: ["/og-image.svg"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "NeuroFit AI",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <meta name="theme-color" content="#0d9488" />
        <meta name="color-scheme" content="light dark" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
