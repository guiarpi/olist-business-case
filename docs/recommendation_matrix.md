# Recommendation Matrix

Actions ranked by effort vs. impact. Impact is judged against the two
biggest levers this analysis found: review score (driven overwhelmingly by
on-time delivery) and revenue concentration risk (top 5% of sellers = 52.39%
of GMV).

| # | Recommendation | Impact | Effort | Priority | Why |
|---|---|---|---|---|---|
| 1 | Enforce delivery-time SLAs on the 250 sellers with a 50%+ late-delivery rate (only R$157.9k revenue, 1% of GMV) | High | Low | **Do first** | These sellers average a 2.15 review score — the single worst cohort in the dataset — while contributing almost nothing to revenue. Suspending or requiring remediation from them has near-zero revenue downside and directly improves platform-wide review scores. |
| 2 | Root-cause the RJ/BA delivery gap (13-14% late vs. 5-6% in SP/PR) | High | Medium | **Do first** | Geography is clearly a real driver, not noise. Likely candidates: carrier coverage, distance from major seller hubs (most sellers are SP-based), or regional logistics partners. Needs operational investigation, not just a policy change. |
| 3 | Build a concierge/support program for the top 5% of sellers (52.39% of GMV) | High | Medium | **Do first** | Revenue is this concentrated — losing even a handful of these sellers to a competitor is a bigger risk than the entire at-risk seller cohort combined. Proactive account management is cheap insurance against a fat-tail risk. |
| 4 | Investigate multi-seller order experience (worse reviews despite *better* on-time rates) | Medium | Medium | Do next | Counterintuitive finding: 2-seller orders are less likely to be late (1.48% vs 8.20%) but score far worse on reviews (2.89 vs 4.12). Points to a UX/communication problem (e.g. confusing partial deliveries) rather than a logistics one — needs qualitative research (support tickets, customer feedback) to confirm before investing in a fix. |
| 5 | Launch a "second order" incentive for first-time buyers | High | Medium | Do next | 97% of customers order exactly once. Classic retention/loyalty programs assume repeat behavior that barely exists here — the bigger unlock is converting more of the 97% into a second purchase, not rewarding a nearly nonexistent repeat-buyer segment. |
| 6 | Reclassify "at_risk" and "lost" customer segments as a win-back campaign target | Medium | Low | Do next | Combined they're ~37,000 customers averaging R$164 spend each with long-but-not-permanent dormancy (344-492 days) — meaningful revenue at stake for a relatively low-cost email/incentive campaign, now that the segment logic is verified correct. |
| 7 | Tier seller onboarding/support investment to match the gold/platinum revenue split | Medium | High | Consider later | Gold tier (304 sellers) actually edges out platinum (50 sellers) on total revenue share (37.47% vs 32.24%) — support/success resourcing should reflect that gold isn't a "minor" tier, but this requires an operational redesign, not a quick fix. |
| 8 | Build a live version of this analysis as a recurring dashboard | Low | High | Consider later | Useful for ongoing monitoring, but this is a one-time historical dataset — only worth the build effort once there's a live, refreshing data source to point it at (see `olist-data-platform`). |

## How to read priority

- **Do first**: high impact, low-to-medium effort — start here.
- **Do next**: real impact, but needs more design/investigation before
  execution, or effort is proportionally higher.
- **Consider later**: valid ideas, but effort or dependencies (a live data
  source, an operational redesign) make them lower priority right now.
