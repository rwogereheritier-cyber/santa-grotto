import type { Metadata, Viewport } from "next";
import { Caveat, Fredoka, Rubik } from "next/font/google";
import "./globals.css";

// Fredoka: names, titles, buttons. Caveat: only the "Santa's Nice List" heading.
const fredoka = Fredoka({
  variable: "--font-fredoka",
  weight: ["500", "600"],
  subsets: ["latin"],
  display: "swap",
});

const caveat = Caveat({
  variable: "--font-caveat",
  weight: "700",
  subsets: ["latin"],
  display: "swap",
});

const rubik = Rubik({
  variable: "--font-rubik",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Santa's Grotto",
  description: "Ski Dubai Santa's Grotto name screens",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fredoka.variable} ${caveat.variable} ${rubik.variable} h-full antialiased`}>
      <body className="min-h-full font-ui">{children}</body>
    </html>
  );
}
