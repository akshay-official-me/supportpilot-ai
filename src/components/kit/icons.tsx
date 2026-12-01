import type { SVGProps } from "react";
const base = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
export const SunIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
export const MoonIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" /></svg>;
export const LockIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
export const GitHubIcon = (p: SVGProps<SVGSVGElement>) => <svg {...base} {...p}><path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.2a2.8 2.8 0 0 0-.8-2.2c2.7-.3 5.5-1.3 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.3 1.3a11.4 11.4 0 0 0-6 0C6.7 2.9 5.7 3.2 5.7 3.2a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.3 9.6c0 4.7 2.8 5.7 5.5 6A2.8 2.8 0 0 0 9 17.8V21" /></svg>;
/** Brand mark: a parcel with a reply tick. */
export const Mark = (p: SVGProps<SVGSVGElement>) => <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden {...p}><rect width="32" height="32" rx="9" fill="var(--primary)" /><path d="M8 12.5 16 8l8 4.5v9L16 26l-8-4.5z" fill="none" stroke="var(--primary-foreground)" strokeWidth="1.8" strokeLinejoin="round" /><path d="m12.5 17 2.7 2.7 5-5.2" fill="none" stroke="var(--primary-foreground)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
export const ToolIcon = ({ tool, ...p }: { tool: string } & SVGProps<SVGSVGElement>) => {
  const d: Record<string, string> = {
    classify_intent: "M4 6h16M4 12h10M4 18h6",
    lookup_order: "M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8",
    search_faq: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5",
    check_policy: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4",
    draft_reply: "M4 20l4-1 11-11-3-3L5 16zM14 6l3 3",
    escalate: "M12 20V6M6 12l6-6 6 6",
  };
  return <svg {...base} {...p}><path d={d[tool] ?? d.classify_intent} /></svg>;
};
/** Hero art: a ticket feeds through three tool nodes into a human approval gate. Decorative. */
export const HeroArt = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 420 200" role="img" aria-label="Illustration: a customer ticket passes through order lookup, policy check and drafting, then waits at a human approval gate" {...p}>
    <rect x="6" y="52" width="104" height="96" rx="12" fill="var(--card)" stroke="var(--border)" strokeWidth="1.5" />
    <rect x="20" y="70" width="56" height="7" rx="3.5" fill="var(--foreground)" opacity=".75" />
    <rect x="20" y="86" width="76" height="5" rx="2.5" fill="var(--muted-foreground)" opacity=".5" />
    <rect x="20" y="98" width="62" height="5" rx="2.5" fill="var(--muted-foreground)" opacity=".5" />
    <rect x="20" y="118" width="48" height="18" rx="9" fill="var(--accent)" opacity=".16" />
    <text x="44" y="130" textAnchor="middle" fontSize="10" fontFamily="var(--font-dm-mono)" fill="var(--accent)">refund?</text>
    <path d="M110 100h30M204 100h8M276 100h8M348 100h20" stroke="var(--primary)" strokeWidth="1.8" strokeDasharray="4 4" />
    {[["lookup", 140], ["policy", 212], ["draft", 284]].map(([l, x]) => (
      <g key={l as string}>
        <rect x={x as number} y="76" width="64" height="48" rx="12" fill="var(--muted)" stroke="var(--border)" />
        <text x={(x as number) + 32} y="104" textAnchor="middle" fontSize="10.5" fontFamily="var(--font-dm-mono)" fill="var(--foreground)">{l as string}</text>
      </g>
    ))}
    <rect x="368" y="60" width="44" height="80" rx="12" fill="var(--primary)" />
    <path d="M381 100l8 8 14-16" fill="none" stroke="var(--primary-foreground)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <text x="390" y="162" textAnchor="middle" fontSize="10" fontFamily="var(--font-dm-mono)" fill="var(--muted-foreground)">human</text>
  </svg>
);
