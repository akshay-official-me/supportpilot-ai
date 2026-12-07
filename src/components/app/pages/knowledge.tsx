"use client";
import { niceDay } from "@/lib/tools";
import { useState } from "react";
import { PageHeader, Button, Card, Badge, Field, inputCls, Empty, Dialog } from "@/components/kit/ui";
import { Icon } from "@/components/kit/icons";
import { useToast } from "@/components/kit/toast";
import { addAudit, can, me, markStep, validateReply, type Faq } from "@/lib/db";
import { setFaq } from "@/lib/tools";
import { POLICY } from "@/lib/data";
import { useWorkspace } from "../workspace";

export function KnowledgePage() {
  const { s, update } = useWorkspace();
  const toast = useToast();
  const role = me(s)?.role;
  const edit = can(role, "edit-kb");
  const [q, setQ] = useState("");
  const [draft, setDraft] = useState<Faq | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const list = s.faq.filter((f) => !q || `${f.q} ${f.a}`.toLowerCase().includes(q.toLowerCase()));
  const gaps = Object.values(s.tickets).filter((t) => t.run?.intent === "policy_question" && t.run.confidence < 0.7).length;
  const sync = (faq: Faq[]) => setFaq(faq.map(({ q, a }) => ({ q, a })));
  function save() {
    if (!draft) return;
    if (!draft.q.trim()) return setErr("Add a question.");
    const e = validateReply(draft.a); if (e) return setErr(e.replace("Reply", "Answer"));
    const isNew = !s.faq.some((f) => f.id === draft.id);
    const next = isNew ? [...s.faq, draft] : s.faq.map((f) => (f.id === draft.id ? draft : f));
    sync(next);
    update((x) => addAudit(markStep({ ...x, faq: next }, "kb"), "—", isNew ? "FAQ added" : "FAQ edited", draft.q.slice(0, 80)));
    setDraft(null); setErr(null); toast(isNew ? "FAQ added. The agent will use it on its next run." : "FAQ saved");
  }
  function remove(f: Faq) {
    const prev = s.faq, next = s.faq.filter((x) => x.id !== f.id);
    sync(next); update((x) => addAudit({ ...x, faq: next }, "—", "FAQ deleted", f.q.slice(0, 80)));
    toast("FAQ deleted", { undo: () => { sync(prev); update((x) => ({ ...x, faq: prev })); } });
  }
  return (
    <>
      <PageHeader title="Knowledge" sub="What the agent is allowed to quote. FAQ answers are yours to edit; refund and escalation rules are code, so the AI can never change them."
        actions={edit && <Button onClick={() => { setErr(null); setDraft({ id: `f-${Date.now()}`, q: "", a: "", updatedAt: new Date().toISOString() }); }}><Icon name="plus" size={16} />Add FAQ</Button>} />
      {!edit && <p role="status" className="mb-3 rounded-lg border border-border bg-muted px-3 py-2 text-sm">Your role ({role ?? "none"}) can read the knowledge base but not edit it.</p>}
      {gaps > 0 && <p className="mb-3 rounded-lg border border-border bg-warn-bg px-3 py-2 text-sm text-warn">{gaps} FAQ ticket{gaps > 1 ? "s were" : " was"} answered with low confidence. Adding an answer here would help.</p>}
      <input aria-label="Search FAQ" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search FAQ" className={`${inputCls} mb-3 max-w-sm`} />
      {list.length === 0 ? <Empty title="No FAQ matches" body="Clear the search or add a new answer." /> :
        <ul className="space-y-2">{list.map((f) => (
          <li key={f.id}><Card><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0 flex-1"><h2 className="text-sm font-semibold">{f.q}</h2><p className="mt-1 text-sm text-muted-foreground">{f.a}</p><p className="mt-1 text-xs text-muted-foreground">Updated {niceDay(f.updatedAt.slice(0, 10))}</p></div>
            {edit && <div className="flex gap-1"><Button size="sm" variant="outline" onClick={() => { setErr(null); setDraft(f); }}>Edit<span className="sr-only"> {f.q}</span></Button><Button size="sm" variant="ghost" onClick={() => remove(f)}>Delete<span className="sr-only"> {f.q}</span></Button></div>}</div></Card></li>
        ))}</ul>}
      <h2 className="mt-8 font-display text-xl font-semibold">Policy <Badge>Code, read-only</Badge></h2>
      <ul className="mt-2 grid gap-2 md:grid-cols-2">{POLICY.sections.map((p) => <li key={p.id}><Card><p className="text-sm font-medium">{p.title}</p><p className="mt-1 text-sm text-muted-foreground">{p.text}</p></Card></li>)}</ul>
      <h2 className="mt-8 font-display text-xl font-semibold">Reply macros</h2>
      <ul className="mt-2 grid gap-2 md:grid-cols-2">{s.macros.map((m) => <li key={m.id}><Card><p className="text-sm font-medium">{m.title} <span className="text-xs font-normal text-muted-foreground">· used {m.uses}×</span></p><p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{m.body}</p></Card></li>)}</ul>
      <Dialog open={!!draft} onClose={() => setDraft(null)} title={draft && s.faq.some((f) => f.id === draft.id) ? "Edit FAQ" : "Add FAQ"}>
        {draft && <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-3">
          <Field label="Question"><input className={inputCls} value={draft.q} maxLength={160} onChange={(e) => setDraft({ ...draft, q: e.target.value })} /></Field>
          <Field label="Answer" hint="Plain text, up to 2000 characters."><textarea className={`${inputCls} min-h-28`} value={draft.a} onChange={(e) => setDraft({ ...draft, a: e.target.value })} /></Field>
          {err && <p role="alert" className="text-sm text-bad">{err}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setDraft(null)}>Cancel</Button><Button type="submit">Save</Button></div>
        </form>}
      </Dialog>
    </>
  );
}
