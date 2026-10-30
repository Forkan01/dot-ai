import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { DotLocalAuthAvailabilityProvider } from "@/components/DotLocalAuthAvailability";
import { dotLocalGoogleAuthStatus } from "@/lib/dotLocalGoogleAuthGate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DOT AI — Learn Visually",
  description: "Explore concepts through interactive DOT scenes and guided visual explanations.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Server-only readiness check. The browser gets a boolean, never secrets.
  const localAuthEnabled = dotLocalGoogleAuthStatus().ready;
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <DotLocalAuthAvailabilityProvider enabled={localAuthEnabled}>
          {children}
        </DotLocalAuthAvailabilityProvider>
      </body>
    </html>
  );
}
