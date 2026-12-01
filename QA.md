# QA — supportpilot-ai (commit 8b09a2f, live https://supportpilot-ai-4nr.pages.dev) — QA Engineer 2, 1 Dec 2026

**Verdict: PASS** (functional/security PASS; Design review PASS). 3 non-blocking fixes below.

## Functional / security (live, real Chromium)
| Check | Result |
|---|---|
| Sample mode in 30s | Click "Return my blanket" → proposal in 60 ms; no key, 0 external requests, 0 console errors |
| Agent trace | classify_intent → lookup_order (AF-48201, $89, matched id) → check_policy (REFUND $89, eligible 11 days) → draft_reply, each step tagged "Rules"/"Heuristic (no LLM)" |
| Approval gate | Run only logs "agent run … proposed refund"; "approved refund" appears in the audit log only after clicking Approve; amount > order total rejected; over-limit/legal-threat tickets escalate with no refund button |
| Audit log | UTC time/ticket/event/detail, survives reload (localStorage, no key inside) |
| Evals | 18 hand-labelled sample tickets, 89% intent / 100% order match shown, labelled rule-based, "live runs never mixed in" (honest; not a 100% claim) |
| Cost per ticket | "EXAMPLE, not measured" label; invalid input shows error |
| Honest demo labelling | "DEMO · sample data for Alder & Finch, a made-up brand", "demo run: rules computed locally, not an LLM" |
| BYOK | Key typed, stored nowhere (localStorage/sessionStorage checked, also after reload); no-key and 401 provider error paths show clear alerts |
| XSS | `<img onerror>` / `<script>` in custom ticket subject+message render as text (e2e, live) |
| CSP | **Present** on live: `/` returns CSP (default-src 'self', object-src none, frame-ancestors none, form-action none) + nosniff + XFO DENY. The first curl I ran got a one-off Cloudflare **522** (headers then were Cloudflare error-page headers, no CSP); 3 repeats and `/index.html` all 200/308 with CSP. Likely what the Tech Lead saw; not reproducible. `connect-src https:` is wide (needed for BYOK) |
| Gates | lint clean, 27 unit pass, `npm audit --omit=dev` 0, no key patterns in git, live e2e 13/13 chromium (incl. axe 0 violations light/dark × 1280/360, 44px, no overflow) |
| axe (my run) | 0 violations ×4; scrollWidth = viewport at 360; 0 targets <44px |

## Design review: no generic AI look: **PASS**
Screenshots in `docs/design-review/` (view1 home, view2 trace+approval, view3 evals; 1280/360 × light/dark).
- Identity: own look — warm paper light theme and designed (not inverted) deep green-black dark theme, serif display + sans + mono pairing, mint/ember accents, dotted-grid hero with custom SVG flow diagram (ticket → lookup → policy → draft → human), custom tool icons per trace step.
- Copy: specific and believable (Alder & Finch, T-01…T-18, real policy numbers); no lorem, no emoji icons.
- Layout/spacing consistent at 360 and 1280; honest labelling reads as part of the design (mono "DEMO" eyebrow, tool badges).
- Nits (non-blocking): the hero + "Try it in 30 seconds" card push the inbox below the fold at 1280 (collapse the card after "Got it" is already there; consider shortening hero); tab row wraps at 360 ("Cost" alone on line 2); no visible motion beyond transitions was observed (no prefers-reduced-motion verification).

## Findings / fixes
1. Low — `PROGRESS.md` is still the template text; replace with this project's done/next/decisions.
2. Low — tab row wraps at 360; make tabs a horizontally scrollable or 2×2 grid.
3. Low — re-curl CSP after each deploy (one transient 522 seen); consider a post-deploy header check in CI.

## Not verified
Real BYOK call against OpenAI/Anthropic/Gemini (mocked only); motion/reduced-motion; Safari/WebKit and Firefox; Lighthouse not run; "Confirm hand-off" send path beyond e2e.

## Re-check after redeploy (d7183e0), 1 Dec 2026 — **PASS**
- CSP + nosniff + XFO still served on live `/` (2 curls, HTTP 200).
- Tab row at 360px: all four tabs on one row (y=1020, 44px high, x 16→258), tablist not overflowing, page scrollWidth 360.
- README: honest — demo is a rule-based heuristic "not an LLM", live mode "only tested against mocked provider responses", Firefox/WebKit/Lighthouse not run, sample data fictional, post-deploy header check documented. No overclaims found.
- Not verified: that the deployed bundle is exactly d7183e0 (README-only commit; tab fix a07eef1 confirmed behaviourally).
