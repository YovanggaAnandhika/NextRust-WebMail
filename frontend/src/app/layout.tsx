import type { Metadata } from "next";
import { ThemeProvider } from "@/contexts/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "DKAMAIL — Self-Hosted Mail & Webmail",
  description: "Enterprise self-hosted mail server dan webmail modern",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="min-h-screen w-full antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
