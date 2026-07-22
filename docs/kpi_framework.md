# KPI Framework

Metrics Olist should track going forward, based on what this analysis found
actually moves the business. Each metric ties to a specific finding, not a
generic BI checklist.

## 1. Delivery reliability (the biggest lever found)

| Metric | Definition | Target / trigger | Why |
|---|---|---|---|
| Platform-wide late delivery rate | % of delivered orders where `delivered_at > estimated_delivery_at` | Alert if > 10% (currently 8.11%) | Directly tied to review score — see below. |
| Seller late-delivery rate | Per-seller version of the above | Flag any seller crossing 25% | The 250 sellers above 50% late rate average a 2.15 review score; this metric should drive automatic escalation, not a quarterly report. |
| Late rate by customer state | Same metric, sliced by `customer_state` | Investigate any state >2x the platform average | RJ (13.47%) and BA (14.04%) are currently well above SP (5.89%) — track whether operational fixes close this gap over time. |

## 2. Review score / customer experience

| Metric | Definition | Target / trigger | Why |
|---|---|---|---|
| Review score gap: on-time vs. late | `avg(review_score | on-time) - avg(review_score | late)` | Track as a leading indicator, not just the aggregate | Currently a 1.72-point gap (4.29 vs 2.57). If this gap narrows without delivery improving, something else is compensating (or the data's changed) and is worth investigating on its own. |
| Negative review rate (score ≤ 2) | % of reviewed orders scoring ≤ 2 | Alert if > 12% platform-wide | Currently 9.22% on-time vs. 54.05% late — this is the metric leadership should see move first if delivery initiatives are working. |
| Multi-seller order review score | `avg(review_score)` where `seller_count > 1` | Investigate if gap to single-seller orders exceeds 1 point | Currently a 1.23-point gap (2.89 vs 4.12) despite multi-seller orders having a *better* on-time rate — flags a UX issue independent of logistics. |

## 3. Revenue concentration / seller risk

| Metric | Definition | Target / trigger | Why |
|---|---|---|---|
| Revenue share of top 5% of sellers | % of total GMV from the top 5% of sellers by revenue | Monitor for sudden drops (churn risk) | Currently 52.39% — a small number of seller relationships carry outsized revenue risk. |
| At-risk seller revenue share | % of GMV from sellers flagged `is_at_risk` | Should stay low (currently 5.98%) | If this climbs, it means quality problems are creeping into higher-revenue sellers, not just the long tail. |
| Seller tier revenue mix | % of GMV per `revenue_tier` | Track gold vs. platinum split | Gold (37.47%) currently exceeds platinum (32.24%) — worth knowing if support/success investment is allocated to match. |

## 4. Customer growth and retention

| Metric | Definition | Target / trigger | Why |
|---|---|---|---|
| Second-order conversion rate | % of first-time customers who place a second order within N days | Baseline first, then set a target | 97% of customers in this dataset never placed a second order — this is the single highest-leverage growth metric given that structural fact, more so than classic retention-cohort metrics. |
| Segment revenue mix (RFM) | % of total spend by `customer_segment` | Track `at_risk`/`lost` share for win-back opportunity | Combined `at_risk` + `lost` customers represent ~37,000 people and R$6.17M of historical spend — worth a dedicated win-back KPI once the segment logic is correct (see the RFM bug fix disclosed in `docs/requirements.md`). |

## Why these and not others

This framework deliberately excludes generic e-commerce metrics (cart
abandonment, page views, etc.) that this dataset can't measure — Olist's
mart layer captures orders, payments, reviews, and delivery timestamps, not
clickstream or funnel data. Every metric above is answerable directly from
`mart_orders`, `mart_seller_performance`, or `mart_customer_segments` today.
