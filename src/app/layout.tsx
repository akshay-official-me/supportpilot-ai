import type { Metadata } from "next";
import { Fira_Mono, Gabarito, Onest } from "next/font/google";
import { AISettingsProvider } from "@/lib/ai-settings";
import { ThemeKeeper, themeInitScript } from "@/components/kit/theme-toggle";
import "./globals.css";

// next/font downloads these free fonts at build time and self-hosts them: no CDN request at runtime.
const sans = Onest({ variable: "--font-onest", subsets: ["latin"] });
const display = Gabarito({ variable: "--font-gabarito", subsets: ["latin"] });
const mono = Fira_Mono({ variable: "--font-fira-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "SupportPilot AI: AI customer-support agent with human approval (demo)",
  description: "Portfolio demo: a tool-using AI support agent for e-commerce with visible steps, human approval, audit log, evals and a cost example. Sample data, bring your own key.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${mono.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        {/* Keep this in <body>: a hand-written <head> here made React hydrate <body> from inside <head> on some loads. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <ThemeKeeper />
        <AISettingsProvider>{children}</AISettingsProvider>
      </body>
    </html>
  );
}
