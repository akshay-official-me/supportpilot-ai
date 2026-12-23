# SupportPilot AI

**Demo project** (portfolio, MIT). A support agent for a fictional online shop, **Alder & Finch**: it reads a ticket, calls tools (order lookup, FAQ, policy check), drafts a reply and **proposes** an action. A human approves before anything happens. All shop data is made up. No real customers, clients or results are behind it.

Live: https://supportpilot-ai-4nr.pages.dev

**Source:** https://github.com/akshay-official-me/supportpilot-ai

## What it does
A multi-page support workspace (landing, one-click demo sign-in) that opens straight into a three-pane inbox, with an optional demo tour:
- **Inbox**: 40 sample tickets with saved views, search, filters, sort, SLA timers, bulk assign/close/CSV export, keyboard (j/k, a/r/e, /) and a new-ticket form.
- **Ticket**: streamed agent trace, draft reply streamed with **citations** and **confidence**, retry, edit-and-rerun, macros, notes, timeline, approve/reject with Undo.
- Refund/cancel decisions come from **deterministic policy code**, never the model. Over-limit, legal-threat or low-confidence tickets escalate.
- **Knowledge** (editable FAQ the agent really uses, read-only policy), **Analytics** (real charts from this workspace's data, CSV, print/PDF), **Evals**, **Audit log** (filter, CSV), **Team** (mock roles: admin, agent, QA, viewer, enforced in the UI), **Integrations** and API keys (simulated), **Usage and billing** (sample plans, no payments), notifications, settings, reset.
- Data persists in this browser (localStorage `supportpilot:v3`). ⌘/Ctrl+K palette, toasts, skeletons, empty and error states, light/dark, 360px, axe 0 violations on every page in tests.

## Two modes, stated honestly
| Mode | What runs | Cost |
|---|---|---|
| Demo (default) | Keyword **rule-based heuristic** in your browser. It is not an LLM. | None |
| Bring your own key | Your OpenAI/Anthropic/Gemini key calls the provider **directly from your browser** for classification and drafting. The key lives in memory only, never in storage or a server. | Billed by your provider |

## Architecture
```mermaid
flowchart LR
  T[Ticket] --> C[Classify: heuristic or LLM]
  C --> L[lookup_order / search_faq]
  L --> P[check_policy: code]
  P --> D[Draft reply: template or LLM]
  D --> H{Human approval}
  H --> A[Audit log]
```

## Run it
```bash
export NODE_ENV=development && npm i
npm run dev            # http://localhost:3000
npm run lint && npm test && npm run build && npm run e2e
```
Competitor research that shaped this build: [research/COMPETITORS.md](research/COMPETITORS.md). Static export: the site is the `out/` folder (deploy: `npx wrangler pages deploy out --project-name <name>`).

## Limits
- Heuristic classifier is simple and will miss unusual wording; that is why low confidence escalates.
- Live mode is only tested against mocked provider responses, not a real key.
- Firefox, WebKit and Lighthouse were not run. Everything is browser-local: no server, no real email, billing or integrations; roles are UI-enforced only.
- The sample "today" is fixed at 2026-12-01 so return windows are reproducible.

## Post-deploy check
After every deploy, confirm the security headers are served (a one-off Cloudflare 522 once returned an error page without them):
```bash
curl -sI https://supportpilot-ai-4nr.pages.dev/ | grep -iE "^HTTP|content-security-policy|x-frame-options|x-content-type-options"
```
Expect HTTP 200 and all three headers; retry once on a 5xx.

## License
MIT. Built by [Akshay Kumar](https://akshay.ceo/), available for freelance AI and full-stack work. Case study: [akshay.ceo/works/supportpilot-ai](https://akshay.ceo/works/supportpilot-ai/).

## Auto-deploy

Every push to `main` runs lint, tests, build and browser tests in [GitHub Actions](https://github.com/akshay-official-me/supportpilot-ai/actions). If all pass, the build is deployed to https://supportpilot-ai-4nr.pages.dev (Cloudflare Pages).
