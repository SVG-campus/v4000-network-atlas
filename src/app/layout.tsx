import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "v4000 Network Atlas — Who, When, Why & How (Summer 2027 -> Nobel)",
  description:
    "Private Strategic Relationship Atlas starting Summer 2027 with Columbia 2-semester deferral, Full-Ride Fallbacks, SIEPR/Fed, Stanford PhD+BioE & Neuro-Silicon labs.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
