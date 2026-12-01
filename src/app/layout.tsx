import type { Metadata } from "next";
import { DM_Mono, DM_Sans, Fraunces } from "next/font/google";
import { AISettingsProvider } from "@/lib/ai-settings";
import { themeInitScript } from "@/components/kit/theme-toggle";
import "./globals.css";

// next/font downloads these free fonts at build time and self-hosts them: no CDN request at runtime.
const sans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });
const display = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });
const mono = DM_Mono({ variable: "--font-dm-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "SupportPilot AI: AI customer-support agent with human approval (demo)",
  description: "Portfolio demo: a tool-using AI support agent for e-commerce with visible steps, human approval, audit log, evals and a cost example. Sample data, bring your own key.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${mono.variable} h-full antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInitScript }} /></head>
      <body className="flex min-h-full flex-col"><AISettingsProvider>{children}</AISettingsProvider></body>
    </html>
  );
}
