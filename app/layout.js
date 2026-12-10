import "./globals.css";
import { Cormorant_Garamond } from "next/font/google";

// ADAPTATION: the canonical theme loads Cormorant Garamond 500/600/700
// via a Google Fonts @import. next/font/google serves the exact same
// family and weights self-hosted from the Vercel build, so headings
// render identically even if Google Fonts is unreachable at runtime.
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata = {
  title: "HerHonour",
  description:
    "If a deepfake, morphed or leaked video of you appears anywhere, HerHonour helps you preserve evidence, get it removed fast, and pursue the uploader through the legal route.",
  icons: { icon: "/herhonour-logo.png", shortcut: "/favicon.ico", apple: "/herhonour-logo.png" },
  other: { "color-scheme": "light dark" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={cormorant.variable}>
      <body>{children}</body>
    </html>
  );
}
