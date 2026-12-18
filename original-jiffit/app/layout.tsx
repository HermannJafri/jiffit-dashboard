import type { Metadata } from "next";
import "antd/dist/reset.css";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";
import { DIWALI_BOOT_SCRIPT } from "@/lib/festive/diwali";

export const metadata: Metadata = {
  title: "Jiffit Operations Dashboard",
  description: "Operations dashboard for Jiffit administrators.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // data-theme is set here, on the server, rather than left to the effect in
  // AppProviders. That effect runs after the first paint, so a theme left to
  // it shows a frame of the wrong one first. The dashboard is light for
  // everyone (stores/theme-store.ts); colorScheme tells the browser to draw
  // its own scrollbars and form controls light too.
  //
  // The Sofia Sans webfont that used to be fetched here went with Jiffit mode:
  // it was named only by [data-theme="jiffit"] rules, which nothing reaches any
  // more, so the two preconnects and the stylesheet were three requests on
  // every page load buying nothing.
  return (
    <html lang="en" data-theme="light" style={{ colorScheme: "light" }} suppressHydrationWarning>
      <head>
        {/* Diwali mode, before the first paint (lib/festive/diwali.ts). */}
        <script dangerouslySetInnerHTML={{ __html: DIWALI_BOOT_SCRIPT }} />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
