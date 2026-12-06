import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { DM_Sans, Nunito } from "next/font/google";
import type { ReactNode } from "react";
import { isClerkConfigured } from "@/shared/auth/clerk-config";
import { MotionProvider } from "@/shared/components/MotionProvider";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  variable: "--font-nunito",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
});

export const metadata: Metadata = {
  title: "BarberQueue — Walk-In Queue Without Waiting Room Guesswork",
  description:
    "Customers scan a QR code, join with just a name, and track live queue progress from any phone.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const appShell = (
    <html lang="en" className={`${nunito.variable} ${dmSans.variable}`}>
      <body className="antialiased">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );

  if (!isClerkConfigured()) {
    return appShell;
  }

  return <ClerkProvider>{appShell}</ClerkProvider>;
}
