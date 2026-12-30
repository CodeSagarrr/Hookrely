/*
 * Root document layout for the Hookrelay frontend.
 * It loads the dashboard font and global design tokens.
 * Route layouts and pages supply the visible application content.
 */
import type { Metadata } from "next";
import { Mona_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { Providers } from "@/components/providers";

const mona = Mona_Sans({
  subsets: ["latin"],
  variable: "--font-mona",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hookrelay",
  description: "Webhook delivery dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={mona.variable}>
      <body className="min-h-screen bg-background font-sans text-foreground">
        <Providers>
          {children}
          <Toaster
            position="bottom-right"
            theme="light"
            toastOptions={{
              className: "border border-border bg-card text-foreground",
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
