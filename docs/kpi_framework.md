# KPI Framework

Metrics Olist should track going forward, based on what this analysis found actually
moves the business. Each ties to a finding, and every baseline is in
`results/README.md`. Definitions follow
[olist-data-platform](https://github.com/guiarpi/olist-data-platform#metric-definitions).

## 1. Delivery reliability

| Metric | Definition | Baseline | Trigger | Why |
|---|---|---|---|---|
| Late delivery rate | Delivered orders delivered on a day after the estimated date ÷ delivered orders | 6.77% | Alert above 8% | The strongest driver of review score found (section 2). |
| Interstate vs in-state late rate | Late rate split by whether seller and customer are in the same state | 8.09% vs 4.52% | Track the gap monthly | Shows whether route fixes (recommendation #1) work. |
| Late rate on priority lanes | SP → RJ, SP → BA, SP → ES | 14.17%, 12.90%, 12.35% | Investigate any lane above 2x in-state | These lanes carry most of the geographic gap. |

## 2. Review score / customer experience

| Metric | Definition | Baseline | Trigger | Why |
|---|---|---|---|---|
| Review gap, on time vs late | avg review (on time) − avg review (late) | 2.02 pts (4.29 vs 2.27) | Track as a leading indicator | If the gap narrows while delivery doesn't improve, something else changed and needs a look. |
| Negative review rate | Reviewed orders scoring ≤ 2 | 14.69% of all reviewed orders | Alert if it rises 2 pts above baseline | The first metric leadership should see move if delivery work is paying off. |
| Multi-seller order review | avg review where `seller_count > 1` | 2.89 for 2-seller orders vs 4.12 single-seller | Investigate a gap above 1 pt | A gap that has nothing to do with lateness points to the split-order experience. |

## 3. Sellers

| Metric | Definition | Baseline | Trigger | Why |
|---|---|---|---|---|
| Seller activation rate | % of new sellers reaching 5 delivered orders within 90 days of their first sale | 66.2% of pre-2018 sellers *ever* reached 5 | Set a target once the 90-day baseline is measured | 43% of sellers never build a track record (recommendation #2). |
| At-risk sellers | Sellers with `risk_status = 'at_risk'` (≥ 5 deliveries and review < 3.0 or late > 20%) | 111 sellers, 3.11% of revenue | Alert if revenue share passes 5% | A rising share means quality problems are reaching bigger sellers. |
| Top 5% revenue share | % of GMV from the top 5% of sellers | 52.39% | Watch for drops (churn of key sellers) | Concentration risk (recommendation #3). |

## 4. Customers

| Metric | Definition | Baseline | Trigger | Why |
|---|---|---|---|---|
| 90-day second-order rate | % of customers with a second delivered order within 90 days of the first (excluding same-day split checkouts) | 1.26% (2.28% including same-day) | Primary success metric for recommendation #5 | 97% of customers order only once. This is the growth lever. |
| Lapsed high-value win-back rate | % of `lapsed_high_value` customers who order again after a campaign | No baseline yet (13,782 customers) | Measure in the first test | Shows whether lapsed spend can be reactivated (recommendation #6). |

## Why these and not others

This framework leaves out generic e-commerce metrics (cart abandonment, page views)
that this data can't measure: the marts hold orders, payments, reviews and delivery
timestamps, not clickstream. Every metric above can be computed from the three marts
today, except the route split, which also needs the seller's state per order (see
`sql/03_late_delivery_drivers.sql`).
