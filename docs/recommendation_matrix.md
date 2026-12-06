# Recommendation Matrix

Actions ranked by effort vs. impact. Every number is from `results/README.md`.
Impact is judged against the levers this analysis found:
- review score, driven mainly by on-time delivery
- delivery reliability, driven by interstate routes out of São Paulo
- seller activation, since 43% of sellers never reach 5 deliveries
- revenue concentration, since the top 5% of sellers bring 52.39% of GMV

| # | Recommendation | Impact | Effort | Priority | Why |
|---|---|---|---|---|---|
| 1 | Fix interstate delivery from São Paulo to RJ, BA and ES: carrier SLAs on those lanes, regional stock or cross-docking, and delivery estimates that reflect the route | High | Medium | **Do first** | The gap follows the route, not the seller. The same SP sellers are 4.66% late inside SP but 14.17% late to RJ and 12.90% to BA, while RJ → RJ is 4.77%. Interstate orders are 64% of single-seller deliveries and run 8.09% late vs 4.52% in-state. Late orders score 2.27 vs 4.29 on time, with 62.4% negative reviews. |
| 2 | Seller activation program: guide new sellers to their first 5 delivered orders (onboarding checklist, listing quality review, first-sale visibility boost) and track it as a KPI | High | Medium | **Do first** | 1,329 sellers (42.94%) never reached 5 deliveries; 535 sold exactly once. This isn't only new sellers: 33.8% of those who joined before 2018 never got there either. Today they bring 4.23% of revenue. Every seller who activates widens a base where 210 sellers bring 52.10% of revenue. |
| 3 | Account management for the top 5% of sellers | High | Medium | **Do first** | They bring 52.39% of GMV (top 20%: 82.06%). Losing a few of them outweighs every other risk in this analysis. |
| 4 | Remediation plan for the 111 at-risk sellers (delivery SLA, then listing restrictions if no improvement) | Medium | Low | **Do first** | With at least 5 deliveries each, they run a 23.55% late rate and a 3.18 avg review vs 6.35% and 4.12 for healthy sellers. They bring only 3.11% of revenue, so enforcement carries little revenue risk. |
| 5 | Second-order program for the 36,141 `recent_one_time` customers (first order in the last ~6 months) | High | Medium | Do next | 97% of customers order once, and only 2.28% order again within 90 days. A negative first review barely changes that (2.80% vs 3.03%), so better delivery alone won't create repeat buyers. This needs a deliberate trigger (offer, category cross-sell, reminder) and an A/B test to size it. |
| 6 | Win-back test for the 13,782 `lapsed_high_value` customers | Medium | Low | Do next | One-time buyers who spent in the top 40% (avg R$ 308, R$ 4.24M total) but haven't returned for ~13 months. Cheap to target, and the response rate shows whether lapsed value can be reactivated at all. |
| 7 | Research the multi-seller order experience | Medium | Medium | Do next | 2-seller orders are rarely late (1.07%) but average a 2.89 review, and 2.90 even when on time. The problem looks like the split-order experience (several parcels, partial deliveries), not timing. Confirm with support tickets before building a fix. |
| 8 | Align seller-success resourcing with the gold tier | Low | High | Consider later | Gold (304 sellers) brings more revenue than platinum (50 sellers): 37.47% vs 32.24%. Worth reflecting in support coverage, but it means an operating-model change. |

## What changed from the first version

The first version of this matrix led with "enforce SLAs on the 250 sellers with a
50%+ late rate". That cohort didn't hold up:
- half of those sellers had no delivered orders at all
- the rest were mostly 1–4 orders
- only 6 sellers have both a 50%+ late rate and at least 5 deliveries

The seller-quality action is now #4, aimed at the 111 sellers with enough history to
judge. Routes (#1) and seller activation (#2) moved up. See "A note on data quality" in
the README.

## How to read priority

- **Do first**: high impact, low-to-medium effort. Start here.
- **Do next**: real impact, but needs a test, more design or more investigation first.
- **Consider later**: valid, but the effort or the dependencies make it lower priority now.
