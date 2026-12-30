import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VIVAH — Indian Wedding Operations & Family Coordination",
  description:
    "Luxury senior-friendly Indian wedding management platform for families, elders, guests, and coordinators.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#080808] text-white font-sans selection:bg-white selection:text-[#080808]">
        {children}
      </body>
    </html>
  );
}
