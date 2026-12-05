import type { Metadata, Viewport } from "next";
import { Caveat, Inter, Playfair_Display } from "next/font/google";
import { Providers } from "@/components/shared/providers";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "I AM HERE — Stories that remain",
    template: "%s · I AM HERE",
  },
  description:
    "An AI-powered way to preserve the voices, memories, and stories of the people who matter most. Interactive prototype with fictional demo content.",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${inter.variable} ${caveat.variable} h-full`}
    >
      <body className="grain min-h-full bg-ink text-cream">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
