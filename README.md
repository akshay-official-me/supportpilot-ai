# SupportPilot AI

**Demo project** (portfolio, MIT). A support agent for a fictional online shop, **Alder & Finch**: it reads a ticket, calls tools (order lookup, FAQ, policy check), drafts a reply and **proposes** an action. A human approves before anything happens. All shop data is made up. No real customers, clients or results are behind it.

Live: https://supportpilot-ai-4nr.pages.dev

## What it does
- 18 sample tickets plus your own; every tool call is shown in a step-by-step trace.
- Refund/cancel decisions come from **deterministic policy code**, never from the model. Over-limit, legal-threat or low-confidence tickets are escalated to a human.
- Human approval, editable reply, validated refund amount, and an audit log (browser localStorage only).
- Eval panel (demo agent only) and a cost-per-ticket **example** (assumptions are editable and labelled).
- Light/dark, 360px layout, keyboard and screen-reader friendly (axe 0 violations in tests).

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
Static export: the site is the `out/` folder (deploy: `npx wrangler pages deploy out --project-name <name>`).

## Limits
- Heuristic classifier is simple and will miss unusual wording; that is why low confidence escalates.
- Live mode is only tested against mocked provider responses, not a real key.
- Firefox, WebKit and Lighthouse were not run. Custom tickets are not persisted.
- The sample "today" is fixed at 2026-12-01 so return windows are reproducible.

## Post-deploy check
After every deploy, confirm the security headers are served (a one-off Cloudflare 522 once returned an error page without them):
```bash
curl -sI https://supportpilot-ai-4nr.pages.dev/ | grep -iE "^HTTP|content-security-policy|x-frame-options|x-content-type-options"
```
Expect HTTP 200 and all three headers; retry once on a 5xx.

## License
MIT. Built by Akshay Kumar, available for freelance AI and full-stack work.
