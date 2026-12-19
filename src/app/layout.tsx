import type { Metadata, Viewport } from "next";
import { Caveat_Brush, Rubik } from "next/font/google";
import "./globals.css";

const caveat = Caveat_Brush({
  variable: "--font-caveat",
  weight: "400",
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
    <html lang="en" className={`${caveat.variable} ${rubik.variable} h-full antialiased`}>
      <body className="min-h-full font-ui">{children}</body>
    </html>
  );
}
