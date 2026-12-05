"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useDb, resetDb } from "@/lib/use-db";
import { me, nowMs, can, ROLE_LABEL, type State } from "@/lib/db";
import { cn } from "@/lib/cn";
import { filterTickets, defaultFilters, timeAgo } from "@/lib/inbox";
import { Icon, Mark } from "@/components/kit/icons";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { Dialog, Skeleton } from "@/components/kit/ui";
import { ToastProvider, useToast } from "@/components/kit/toast";
import { WorkspaceCtx } from "./workspace";

const NAV = [
  { href: "/app/inbox/", label: "Inbox", icon: "inbox" },
  { href: "/app/knowledge/", label: "Knowledge", icon: "book" },
  { href: "/app/analytics/", label: "Analytics", icon: "chart" },
  { href: "/app/evals/", label: "Evals", icon: "flask" },
  { href: "/app/audit/", label: "Audit log", icon: "shield" },
] as const;
const NAV2 = [
  { href: "/app/team/", label: "Team", icon: "users" },
  { href: "/app/integrations/", label: "Integrations & API", icon: "plug" },
  { href: "/app/billing/", label: "Usage & billing", icon: "card" },
  { href: "/app/settings/", label: "Settings", icon: "gear" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return <ToastProvider><Inner>{children}</Inner></ToastProvider>;
}

function Inner({ children }: { children: ReactNode }) {
  const [s, update] = useDb();
  const router = useRouter();
  const path = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 30_000); return () => clearInterval(t); }, []);
  useEffect(() => { if (s && !s.me) router.replace("/signin/"); }, [s, router]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setNavOpen(false); }, [path]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); }
      else if (e.key === "?" && !/INPUT|TEXTAREA|SELECT/.test(tag ?? "")) { setHelp(true); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  const openPalette = useCallback(() => setPalette(true), []);
  const now = useMemo(() => (s ? nowMs(s) : 0), [s, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!s || !s.me) {
    return (
      <div className="flex min-h-screen" aria-busy="true" aria-label="Loading workspace">
        <div className="hidden w-[76px] shrink-0 bg-rail lg:block" />
        <div className="hidden w-[340px] shrink-0 space-y-3 border-r border-border p-4 lg:block">{Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
        <div className="flex-1 space-y-4 p-6"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-28" /><Skeleton className="h-64" /></div>
      </div>
    );
  }
  const user = me(s)!;
  const openCount = filterTickets(s, defaultFilters()).length;
  const isInbox = path === "/app/" || path.startsWith("/app/inbox");
  const active = (h: string) => (h === "/app/inbox/" ? isInbox : path.startsWith(h));
  const moreActive = NAV2.some((n) => active(n.href));
  const item = (n: { href: string; label: string; icon: string }, cls: string, on: string) => (
    <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} className={cn("relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] leading-tight", cls, active(n.href) && on)}>
      <Icon name={n.icon} /><span>{n.label}</span>
      {n.icon === "inbox" && openCount > 0 && <span className="tnum absolute right-1 top-1 min-w-5 rounded-full bg-accent px-1 text-center text-[10px] font-bold text-background">{openCount}</span>}
    </Link>
  );
  const moreButton = (cls: string) => (
    <button onClick={() => setNavOpen(true)} aria-haspopup="dialog" className={cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] leading-tight", cls)}><Icon name="menu" /><span>More</span></button>
  );

  return (
    <WorkspaceCtx.Provider value={{ s, update, now, openPalette }}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">Skip to content</a>
      <div className="app-frame flex min-h-screen flex-col lg:h-dvh lg:flex-row lg:overflow-hidden">
        <aside className="rail relative z-30 hidden w-[76px] shrink-0 flex-col items-center gap-1 bg-rail py-3 text-rail-fg lg:flex">
          <Link href="/app/" aria-label="SupportPilot inbox" className="mb-2 flex min-h-11 items-center"><Mark /></Link>
          <nav aria-label="Main" className="flex min-h-0 w-full flex-1 flex-col gap-1 overflow-y-auto px-1.5">
            {NAV.map((n) => item({ ...n, label: n.label === "Audit log" ? "Audit" : n.label }, "hover:bg-rail-on", "bg-rail-on font-semibold text-white"))}
            {moreButton(cn("hover:bg-rail-on", moreActive && "bg-rail-on font-semibold text-white"))}
          </nav>
          <Utilities s={s} user={user} update={update} now={now} openPalette={openPalette} rail />
        </aside>
        <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-1 border-b border-border bg-background px-3 lg:hidden">
          <Link href="/app/" className="flex min-h-11 min-w-0 items-center gap-2"><Mark /><span className="truncate font-display text-lg font-semibold">SupportPilot</span></Link>
          <div className="flex items-center gap-1"><Utilities s={s} user={user} update={update} now={now} openPalette={openPalette} /></div>
        </header>
        <main id="main" className="min-w-0 flex-1 pb-20 lg:overflow-y-auto lg:pb-0" tabIndex={-1}>
          {isInbox ? children : <div className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-8">{children}</div>}
        </main>
        <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 gap-1 border-t border-border bg-card px-1 py-1 lg:hidden">
          {NAV.slice(0, 4).map((n) => item(n, "text-muted-foreground", "bg-primary/12 font-semibold text-primary"))}
          {moreButton("text-muted-foreground")}
        </nav>
        {navOpen && (
          <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Navigation" onKeyDown={(e) => e.key === "Escape" && setNavOpen(false)}>
            <button className="absolute inset-0 bg-black/50" aria-label="Close navigation" onClick={() => setNavOpen(false)} />
            <nav aria-label="All pages" className="slidein absolute inset-y-0 right-0 flex w-72 max-w-[85%] flex-col gap-1 overflow-y-auto bg-card p-3 shadow-xl lg:left-[76px] lg:right-auto">
              {[...NAV, ...NAV2].map((n, i) => (
                <Link key={n.href} href={n.href} autoFocus={i === 0} aria-current={active(n.href) ? "page" : undefined} onClick={() => setNavOpen(false)} className={cn("flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm", active(n.href) ? "bg-primary/12 font-semibold text-primary" : "hover:bg-muted")}><Icon name={n.icon} />{n.label}</Link>
              ))}
              <p className="mt-auto px-3 pt-4 text-xs text-muted-foreground">{s.settings.workspace} · sample data, fictional shop.<br />Press ⌘K to search or ? for shortcuts.</p>
            </nav>
          </div>
        )}
      </div>
      <Palette open={palette} onClose={() => setPalette(false)} s={s} now={now} />
      <Dialog open={help} onClose={() => setHelp(false)} title="Keyboard shortcuts">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {[["⌘K / Ctrl K", "Command palette: jump anywhere, run actions"], ["?", "This list"], ["j / k", "Next / previous ticket in the inbox"], ["/", "Focus inbox search"], ["a", "Approve the proposed action (inbox)"], ["r", "Regenerate the draft (inbox)"], ["e", "Edit the draft (inbox)"], ["Esc", "Close dialogs and menus"]].map(([k, v]) => (
            <div key={k} className="contents"><dt><kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-xs">{k}</kbd></dt><dd className="text-muted-foreground">{v}</dd></div>
          ))}
        </dl>
      </Dialog>
    </WorkspaceCtx.Provider>
  );
}

function Utilities({ s, user, update, now, openPalette, rail }: { s: State; user: NonNullable<ReturnType<typeof me>>; update: (f: (s: State) => State) => void; now: number; openPalette: () => void; rail?: boolean }) {
  const [bell, setBell] = useState(false);
  const path = usePathname();
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setBell(false); }, [path]);
  const unread = s.notices.filter((n) => !n.read).length;
  const btn = cn("relative flex min-h-11 min-w-11 items-center justify-center rounded-xl", rail ? "hover:bg-rail-on" : "hover:bg-muted");
  return (
    <>
      <button onClick={openPalette} className={btn} aria-label="Open command palette" title="Search (⌘K)"><Icon name="search" /></button>
      <div className="relative">
        <button onClick={() => setBell((b) => !b)} className={btn} aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} aria-expanded={bell}>
          <Icon name="bell" />{unread > 0 && <span className="tnum absolute right-0.5 top-0.5 min-w-4 rounded-full bg-accent px-1 text-center text-[10px] font-bold text-background">{unread}</span>}
        </button>
        {bell && <NoticePanel s={s} update={update} now={now} close={() => setBell(false)} pos={rail ? "fixed bottom-3 left-[84px]" : "fixed right-3 top-14"} />}
      </div>
      <ThemeToggle />
      <UserMenu s={s} user={user} pos={rail ? "fixed bottom-3 left-[84px]" : "absolute right-0 top-12"} />
    </>
  );
}

function UserMenu({ s, user, pos }: { s: State; user: NonNullable<ReturnType<typeof me>>; pos: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", h); document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", h); document.removeEventListener("keydown", k); };
  }, [open]);
  const initials = user.name.split(" ").map((w) => w[0]).join("");
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`Account menu for ${user.name}`} className="flex min-h-11 min-w-11 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{initials}</button>
      {open && (
        <div className={cn("z-40 w-64 rounded-xl border border-border bg-card p-2 text-foreground shadow-xl", pos)}>
          <div className="px-3 py-2"><p className="text-sm font-semibold">{user.name}</p><p className="text-xs text-muted-foreground">{user.email}</p><p className="mt-1 text-xs">Role: {ROLE_LABEL[user.role]}</p></div>
          <Link href="/app/settings/" className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-muted"><Icon name="gear" size={16} />Settings</Link>
          <button className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-sm hover:bg-muted" onClick={() => { void s; router.push("/signin/?out=1"); }}><Icon name="logout" size={16} />Sign out</button>
        </div>
      )}
    </div>
  );
}

function NoticePanel({ s, update, now, close, pos }: { s: State; update: (f: (s: State) => State) => void; now: number; close: () => void; pos: string }) {
  const router = useRouter();
  return (
    <div className={cn("z-40 w-[min(22rem,calc(100vw-24px))] rounded-xl border border-border bg-card text-foreground shadow-xl", pos)} role="region" aria-label="Notifications">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5"><p className="text-sm font-semibold">Notifications</p>
        <button className="min-h-9 text-xs text-accent underline" onClick={() => update((x) => ({ ...x, notices: x.notices.map((n) => ({ ...n, read: true })) }))}>Mark all read</button></div>
      <ul className="max-h-80 overflow-y-auto">
        {s.notices.length === 0 && <li className="p-4 text-sm text-muted-foreground">You&apos;re all caught up.</li>}
        {s.notices.map((n) => (
          <li key={n.id} className="border-b border-border/60 last:border-0">
            <button className="block min-h-11 w-full px-4 py-2.5 text-left hover:bg-muted" onClick={() => { update((x) => ({ ...x, notices: x.notices.map((m) => (m.id === n.id ? { ...m, read: true } : m)) })); close(); if (n.href) router.push(n.href); }}>
              <span className="flex items-center gap-2 text-sm font-medium">{!n.read && <span className="h-2 w-2 rounded-full bg-accent" aria-label="unread" />}{n.title}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{n.body}</span><span className="mt-0.5 block text-xs text-muted-foreground">{timeAgo(n.at, now)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Cmd = { id: string; label: string; hint: string; run: () => void };
function Palette({ open, onClose, s, now }: { open: boolean; onClose: () => void; s: State; now: number }) {
  const router = useRouter();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const go = useCallback((href: string) => () => router.push(href), [router]);
  const cmds = useMemo<Cmd[]>(() => {
    const pages = [...NAV, ...NAV2].map((n) => ({ id: n.href, label: `Go to ${n.label}`, hint: "Page", run: go(n.href) }));
    const actions: Cmd[] = [
      { id: "new", label: "New ticket", hint: "Action", run: go("/app/inbox/?new=1") },
      { id: "theme", label: "Toggle light / dark", hint: "Action", run: () => { const d = !document.documentElement.classList.contains("dark"); document.documentElement.classList.toggle("dark", d); try { localStorage.setItem("theme", d ? "dark" : "light"); } catch { /* */ } } },
      { id: "export", label: "Go to analytics and export", hint: "Action", run: go("/app/analytics/") },
      { id: "reset", label: "Reset demo data", hint: "Action", run: () => { if (can(me(s)?.role, "reset")) { resetDb(); router.push("/signin/"); } else toast("Only an Admin can reset the workspace.", { tone: "bad" }); } },
    ];
    const tickets = s.order.map((id) => s.tickets[id]).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((t) => ({ id: `t-${t.id}`, label: `${t.id} · ${t.subject}`, hint: `${t.name} · ${timeAgo(t.createdAt, now)}`, run: go(`/app/inbox/?t=${t.id}`) }));
    return [...pages, ...actions, ...tickets];
  }, [s, go, router, toast, now]);
  const shown = useMemo(() => { const t = q.trim().toLowerCase(); return (t ? cmds.filter((c) => `${c.label} ${c.hint}`.toLowerCase().includes(t)) : cmds.slice(0, 14)).slice(0, 12); }, [cmds, q]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (open) { setQ(""); setI(0); setTimeout(() => inputRef.current?.focus(), 30); } }, [open]);
  const run = (c?: Cmd) => { if (!c) return; onClose(); c.run(); };
  return (
    <Dialog open={open} onClose={onClose} title="Command palette">
      <div role="combobox" aria-expanded="true" aria-haspopup="listbox" aria-controls="pal-list">
        <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} aria-label="Search pages, tickets and actions" aria-activedescendant={shown[i] ? `pal-${i}` : undefined}
          placeholder="Search pages, tickets, actions…" className="min-h-11 w-full rounded-lg border border-border bg-background px-3 text-sm"
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(shown.length - 1, x + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(0, x - 1)); } else if (e.key === "Enter") run(shown[i]); }} />
      </div>
      <ul id="pal-list" role="listbox" aria-label="Results" className="mt-2 max-h-72 overflow-y-auto">
        {shown.length === 0 && <li className="p-3 text-sm text-muted-foreground">No match. Try a ticket id, a customer or “settings”.</li>}
        {shown.map((c, n) => (
          <li key={c.id} id={`pal-${n}`} role="option" aria-selected={n === i} onMouseMove={() => setI(n)} onClick={() => run(c)}
            className={cn("flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-sm", n === i && "bg-muted")}>
            <span className="truncate">{c.label}</span><span className="shrink-0 text-xs text-muted-foreground">{c.hint}</span>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
