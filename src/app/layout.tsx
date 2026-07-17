import type { Metadata } from "next";
import { Space_Grotesk, Inter } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  weight: ["500", "600", "700"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Duka rya Maman Rosette — Gestion",
  description: "Gestion du commerce",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className={`${spaceGrotesk.variable} ${inter.variable} font-sans bg-[#F7F5F1] text-[#1C2321]`}>
        <div className="max-w-[480px] mx-auto min-h-screen relative pb-24">
          {children}
        </div>
      </body>
    </html>
  );
}