import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { ClientToaster } from "@/components/features/ClientToaster";
import { ThemeProvider } from "@/components/features/ThemeProvider";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://ytdler.live",
  ),
  title: "YTDLER - Online Video, Audio & Clip Downloader",
  description:
    "Save public videos, vertical clips, audio tracks, trimmed segments, HD covers, and SRT/VTT captions straight to your device. Fast, free, and no account needed.",
  alternates: {
    canonical: "/",
  },
};

const themeInitScript = `
(function(){
  try {
    var stored = localStorage.getItem('ytdler-theme');
    var dark = stored ? stored === 'dark' : true;
    document.documentElement.classList.toggle('dark', dark);
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_URL || "https://api.ytdler.live";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${archivo.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href={API_ORIGIN} crossOrigin="anonymous" />
        <link rel="dns-prefetch" href={API_ORIGIN} />
        <link rel="preconnect" href="https://i.ytimg.com" />
        <link rel="dns-prefetch" href="https://i.ytimg.com" />
      </head>
      <body className="font-sans">
        <ThemeProvider>
          {children}
          <ClientToaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
