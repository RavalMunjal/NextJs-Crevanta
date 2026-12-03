import { Sora, Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import LayoutShell from "@/components/LayoutShell";

// Typography System: Sora for headings, Plus Jakarta Sans for UI, IBM Plex Mono for IDs/references
const sora = Sora({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-sora",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
});

export const metadata = {
  title: "CREVANTA — Freelance Project & Client Management",
  description:
    "Create. Manage. Grow. A modern creative workspace for freelance client management, project tracking, deliverables, payments, and business reports.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${sora.variable} ${jakarta.variable} ${plexMono.variable}`}
    >
      <body className="antialiased bg-ivory text-ink font-sans">
        <LayoutShell>{children}</LayoutShell>
      </body>
    </html>
  );
}
