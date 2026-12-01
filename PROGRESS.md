# supportpilot-ai PROGRESS
Done (1 Dec 2026): v2 product upgrade built to PRODUCT-UPGRADE.md: landing, demo sign-in, onboarding, 11-route app shell (inbox, ticket, knowledge, analytics, evals, audit, team, integrations, billing, settings), seeded persistent data (supportpilot:v2), streaming + citations + confidence, palette, exports.
Research: research/COMPETITORS.md (Fin, Zendesk, Decagon, Gorgias, Front).
Gates: lint 0 errors, 33 unit, build, 11 e2e (chromium) incl. axe 0 on every page, light+dark, 1280+360px, no horizontal scroll.
Decisions: policy stays code; demo = labelled heuristic; sample clock starts 2026-12-01 then runs live; static export so ticket is ?t=ID.
Known: BYOK tested only with mocks; Firefox/WebKit/Lighthouse not run; roles UI-only; integrations/billing simulated.
Next: QA PASS on the v2 deploy; run the README CSP check after each deploy.
