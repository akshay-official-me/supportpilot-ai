# supportpilot-ai PROGRESS
Done (1 Dec 2026): v1 live at https://supportpilot-ai-4nr.pages.dev (Cloudflare Pages project supportpilot-ai). QA PASS incl. design review (see QA.md, docs/design-review/).
Features: agent trace (classify, lookup, FAQ, policy, draft, escalate), human approval + audit log (localStorage supportpilot:v1), 18-ticket eval panel (demo agent only), cost-per-ticket example, BYOK live path, own identity (Alder & Finch).
Gates: lint, 27 unit, build, 13 e2e (chromium) incl. axe 0 and 44px targets.
Decisions: policy is deterministic code (LLM never decides money); demo = labelled heuristic; fixed sample "today" 2026-12-01; keys never persisted.
Known: BYOK only tested with mocked responses; Firefox/WebKit/Lighthouse not run; custom tickets not persisted.
Next: after each deploy run the CSP check in README.
