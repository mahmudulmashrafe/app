import type { Metadata } from "next";
import "@fontsource-variable/sora";
import "@fontsource-variable/manrope";
import "./globals.css";
import { COMPANY, SUMMARY } from "@/lib/company";
import { ROOT } from "@/lib/hosts";

export const metadata: Metadata = {
  metadataBase: new URL(`https://${ROOT}`),
  title: `${COMPANY}: useful apps that stay out of your way`,
  description: SUMMARY,
};

// Runs before the page paints, so the wrong theme never flashes.
const theme = `try{var t=localStorage.getItem("theme")}catch(e){}document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
      <body>{children}</body>
    </html>
  );
}
