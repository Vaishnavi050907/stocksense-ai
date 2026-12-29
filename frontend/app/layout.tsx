import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StockSense AI — Evidence before opinions",
  description: "Beginner-friendly Indian stock research and hypothetical risk learning."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
