# SupportPilot AI: competitor research
Written 1 Dec 2026 (before the upgrade build). Public pages only; prices "as seen 1 Dec 2026". Inspiration only: no brand, text, logos or layouts are copied.
Verification note: some pages blocked automated reading (Decagon pricing 404, Gorgias site refused, G2 403), so those items come from search-result summaries and are marked *not verified*. Vendor claims are vendor claims.

## 1. Intercom Fin: https://fin.ai/ · https://www.intercom.com/pricing
- **Core:** AI agent trained on your knowledge, policies and rules; multi-step "Procedures" that read/write third-party systems (incl. refunds); simulations and regression tests before going live; built-in QA, insights, alerts; chat, email, voice, Slack, social; hands off to humans with context; can sit on top of Zendesk, Salesforce, HubSpot, Freshdesk.
- **Onboarding:** trial connects email/apps and invites teammates. Setup of the knowledge base is described by reviewers as time-consuming.
- **Pricing:** $0.99 per resolved "outcome" (none charged if Fin fails or the customer asks for a human); helpdesk seats Essential $19 / Advanced $85 / Expert $132 per seat/month (annual); Copilot $29 per teammate.
- **Praise (G2 ~4.5, ~3,850 reviews):** ease of use, automation, time saved. **Complaints:** price (92 reviews), support (88), limited customisation (83), upsells.
## 2. Zendesk AI agents: https://www.zendesk.com/service/ai/ai-agents/ · https://www.zendesk.com/pricing/
- **Core:** automated resolution on messaging/email/voice, actions through connected systems, routing with context, simulation-style testing, ROI calculator; analytics in a separate product.
- **Pricing:** Suite Team $55 / Professional $115 per agent/month (annual); automated resolutions metered (5-10 included per agent, then pay-as-you-go ~US$2.00); Copilot $50 per agent.
- **Praise:** knowledge-base deflection, many languages (via competitor blogs, possibly biased). **Complaints:** add-ons stack up, heavy setup, slow support (Trustpilot ~1.8 via eesel.ai).
## 3. Decagon: https://decagon.ai/
- **Core:** natural-language "Agent Operating Procedures", voice/chat/email, always-on QA ("Watchtower"), simulations, A/B experiments, knowledge suggestions.
- **Pricing:** no public price list (per conversation or per resolution; third-party estimates unverified).
- **Praise (G2, only ~18-31 reviews):** support, fast delivery. **Complaint (competitor blog, unverified):** hard to see why the agent decided something.
## 4. Gorgias AI Agent (Shopify-first): https://docs.gorgias.com/en-US/helpdesk-pricing-199382
- **Core (search summaries, *not verified*):** Shopify order data, refunds and order edits inside the helpdesk, guidance/knowledge configuration.
- **Pricing:** helpdesk priced per ticket (plans from $10/month; docs example 300 tickets = $60 + $0.40 overage); AI Agent about $0.85-$1.00 per automated interaction, which also counts as a ticket (double metering).
- **Praise:** Shopify integration. **Complaints:** price for small shops, knowledge setup, Shopify-only AI.
## 5. Front: https://front.com/ · https://front.com/pricing
- **Core:** shared inbox with assignment, @mentions and tagging; AI agents addressable like teammates; Autopilot with Playbooks, Copilot, Smart QA/CSAT, analytics; 160+ integrations; SOC 2 / ISO / GDPR listed.
- **Pricing:** Starter $25 (≤10 seats), Professional $65, Enterprise $105 per seat/month (annual); Autopilot from $0.39 per conversation; 14-day trial, no card.
- **Praise (G2 4.7, 2,456 reviews):** intuitive inbox, collaboration. **Complaints:** email threading, learning curve (62), limited features (56), mobile app.

## Feature matrix (Y = shown on their public pages, ~ = partial/unclear, N = not found; ours = built in this demo)
| Feature | Fin | Zendesk | Decagon | Gorgias | Front | **SupportPilot** |
|---|---|---|---|---|---|---|
| Shared inbox, views, bulk actions | Y | Y | ~ | Y | Y | Y |
| AI draft with human approval gate | ~ | ~ | ~ | ~ | Y (Copilot) | **Y, required for money** |
| Visible step-by-step agent trace | ~ | ~ | ~ | N | N | **Y** |
| Citations to policy/KB per draft | ~ | ~ | ~ | N | N | **Y** |
| Confidence shown + auto-escalate | N | N | N | N | N | **Y** |
| Refund rules as deterministic code | N | N | N | N | N | **Y** |
| Edit-and-rerun, regenerate | ~ | ~ | ~ | N | ~ | Y |
| Pre-launch simulations / evals | Y | Y | Y | N | ~ | Y (labelled eval set) |
| Macros / saved replies | Y | Y | ~ | Y | Y | Y |
| SLA timers | Y | Y | ~ | Y | Y | Y |
| Roles and audit log | Y | Y | ~ | ~ | Y | Y (per-action audit) |
| Analytics (resolution, CSAT, cost) | Y | Y | Y | Y | Y | Y (from the app's own data) |
| Public, simple pricing | ~ | ~ | N | ~ | Y | Y (flat plans, no per-resolution fees) |

## Best features to adopt (in our own words and look)
1. Inbox with saved views, filters, sort, bulk assign/resolve (Front, Zendesk).
2. Macros / saved replies and a knowledge base editor (all five).
3. SLA countdown badges and an "at risk" view (Zendesk, Front).
4. Resolution/deflection, CSAT, cost-per-ticket analytics with metric definitions shown (Fin, Front Compass).
5. Pre-launch evals before changing rules (Fin simulations, Decagon).
6. Knowledge-gap detection (Fin, Decagon).
7. Roles and an audit trail (Zendesk, Front).
## Where we beat them
1. **Reasoning you can read.** Every tool call, source and confidence is on screen; competitors' reviewers complain the AI is a black box.
2. **Money rules are code, not model output.** Refund limits, windows and final-sale are deterministic, with a human approval gate. No per-resolution billing incentive to over-count "resolved".
3. **Honest, flat pricing and cost transparency.** A cost-per-ticket model with editable assumptions replaces stacked seats + per-outcome + add-on fees. Works with no key (labelled rule-based demo) or bring-your-own key.
