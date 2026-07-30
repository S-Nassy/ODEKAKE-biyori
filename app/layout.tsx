import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PwaRegister } from "./pwa-register";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000",
  ),
  title: "ジブリも海水浴も神様も！子どもに戻る夏！｜ODEKAKE日和",
  description: "一緒にワクワクしようね♪ 名古屋・鳥羽・伊勢をめぐる、二人の夏休み旅行プラン。",
  applicationName: "ODEKAKE日和",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ODEKAKE日和",
  },
  formatDetection: { telephone: false },
  openGraph: {
    title: "ジブリも海水浴も神様も！子どもに戻る夏！",
    description: "一緒にワクワクしようね♪ 仲良く盛り上がる二人の夏休み",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
    type: "website",
    locale: "ja_JP",
  },
  twitter: {
    card: "summary_large_image",
    title: "ジブリも海水浴も神様も！子どもに戻る夏！",
    description: "名古屋・鳥羽・伊勢をめぐる二人の夏休み",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#128fd1",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <head>
        <link rel="apple-touch-startup-image" href="/splash/iphone-portrait.png" media="(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3)" />
        <link rel="apple-touch-startup-image" href="/splash/iphone-pro-portrait.png" media="(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)" />
        <link rel="apple-touch-startup-image" href="/splash/ipad-portrait.png" media="(min-device-width: 768px) and (max-device-width: 1024px)" />
      </head>
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
