# supportpilot-ai PROGRESS
Done (1 Dec 2026): v2 product upgrade built to PRODUCT-UPGRADE.md: landing, demo sign-in, onboarding, 11-route app shell (inbox, ticket, knowledge, analytics, evals, audit, team, integrations, billing, settings), seeded persistent data (supportpilot:v2), streaming + citations + confidence, palette, exports.
Research: research/COMPETITORS.md (Fin, Zendesk, Decagon, Gorgias, Front).
Gates: lint 0 errors, 33 unit, build, 11 e2e (chromium) incl. axe 0 on every page, light+dark, 1280+360px, no horizontal scroll.
Decisions: policy stays code; demo = labelled heuristic; sample clock starts 2026-12-01 then runs live; static export so ticket is ?t=ID.
Design pass (6 Dec 2026 IST, QA design audit): opens on a full-height 3-pane inbox with icon rail (bottom bar on phones), no overview/welcome modal, filters behind one button, plain agent step names, open tickets pre-worked and fresh (state key v3), evals shown on arrival, HTML day columns, new landing, Gabarito/Onest. Gates: 33 unit, 12 e2e. Not yet re-scored by QA.
Known: BYOK tested only with mocks; Firefox/WebKit/Lighthouse not run; roles UI-only; integrations/billing simulated.
Design QA fixes (6 Dec): reply box auto-grows, dark scrollbars; 7/14 days filters every figure (cohort = tickets opened in range); pinned Approve bar; landing rebuilt around a playable approval; inbox sorts by due time; trace follows the decision. Gates: 35 unit, 14 e2e. Re-score pending.
Next: QA PASS on the v2 deploy; run the README CSP check after each deploy.
Verified (5 Dec 2026 UTC): redesign live and matches the local build's markup; tests green locally; /data/brand/demo-screens retaken from live. Design QA re-score pending.
Verified live (6 Dec IST): Design QA fixes deployed and checked in Chromium at 1280/360; demo screens retaken. QA re-score pending.
Design QA 7 Dec (7.8) fixes: all 5 items, 855950c. 'agent' = AI only, people = support rep; e2e port 4693 (4391 clashed with invoicedesk); state key v4. Gates: 36 unit, 14 e2e + axe. QA re-score pending.
Design QA round 2 (7 Dec, 7.8): all 5 items, 5f1086a. Audit = cards below lg, wording in lib/audit-labels.ts; landing ends with policy outcomes (plans now only on Billing); state key v5. 38 unit, 15 e2e+axe. Last fix round; QA re-score pending.
- 7 Dec: fixed random light-mode load + React #418 (theme script moved into <body>, ThemeKeeper; e2e now serves with public/_headers). "an $89.00" wording.
