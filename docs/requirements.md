# Requirements Document

## Scenario

You are a data analyst hired by Olist (a Brazilian e-commerce marketplace
connecting small sellers to customers) to advise on seller growth strategy.
Leadership wants to know: which seller segments are most profitable, what's
driving late deliveries and bad reviews, and what should the company do
about it.

## Business questions

1. Which seller segments generate the most revenue, and how concentrated is
   that revenue?
2. Are at-risk sellers (poor reviews or high late-delivery rates) a material
   share of the business, or a manageable long tail?
3. What actually drives late delivery — is it a seller-level problem, a
   geography problem, or both?
4. How much does late delivery actually hurt review scores? Is it worth
   fixing, or is it noise?
5. What does the customer base look like through an RFM (recency, frequency,
   monetary) lens, and what does that imply about retention vs. acquisition
   priorities?
6. How many sellers ever build a real track record on the platform? (Added
   after the audit described below showed that 43% of sellers have too few
   deliveries to judge.)

## Analytical approach

All analysis runs against the `mart_orders`, `mart_seller_performance` and
`mart_customer_segments` tables produced by
[`olist-data-platform`](https://github.com/guiarpi/olist-data-platform). No new
data modelling happens in this repo, only SQL on top of the marts. The one
exception is the route analysis in `sql/03`, which reads seller location per
order from the platform's staging views, because an order can have several
sellers and the order mart carries none. `scripts/run_analysis.py` runs every
query and writes `results/README.md`; every number in the summary, deck and
dashboard traces to a table there.

Method, per question:
- **Revenue concentration**: group sellers by `revenue_tier`, compute % of
  total revenue by tier; separately rank sellers by revenue and check what
  share of revenue the top 20% and top 5% (by seller count) generate.
- **Seller risk**: compare `risk_status` groups (at_risk / healthy /
  insufficient_history) on revenue share, late rate and review score. Rates
  are order-weighted, never averages of per-seller averages.
- **Late delivery drivers**: cross late rate against customer state, the
  seller-state → customer-state route, and the number of distinct sellers on
  the order.
- **Seller activation**: distribution of delivered orders per seller, by the
  quarter the seller joined, to separate "new" from "never activated".
- **Review score impact**: compare average review score and % negative
  reviews (score ≤ 2) between on-time and late orders, directly.
- **RFM segmentation**: read the segment distribution from
  `mart_customer_segments`, the frequency distribution, second-order
  conversion within 90 days, and whether a bad first review lowers it.

## Assumptions and caveats

- **Static historical dataset (2016–2018)**. All findings describe what
  happened in that window; no claim is made about current Olist operations
  or whether these dynamics still hold today.
- **Data quality issues were found and fixed at the source, in two rounds.**
  1. While building this analysis, two bugs in `olist-data-platform`:
     - a cartesian join inflated seller revenue ~2000x
     - an inverted RFM scoring labelled the *lowest* spenders "champions"
  2. A later audit of the whole portfolio found four more:
     - same-day deliveries were counted late (late rate 8.11% → 6.77%)
     - the at-risk flag judged sellers on 1–3 orders (545 → 111 at-risk sellers)
     - RFM segments were assigned arbitrarily because 97% of customers tie on
       frequency, and changed between rebuilds
     - in this repo, `sql/04` put 125 sellers with *no* deliveries into the
       "50%+ late" bucket, so the headline "250 chronically late sellers" was wrong

  Every number here now comes from the corrected marts. The platform README lists
  each fix and the test that guards it. Disclosed deliberately: an analyst should
  catch this before a recommendation goes out, and say so when they do.
- **`review_score` reflects the most recent review per order** where an
  order received more than one, chosen deterministically (`int_order_reviews`
  upstream).
- **Late = delivered on a calendar day after the estimated delivery date.**
  Customers see a date, not a time, so same-day delivery counts as on time.
- **No causal claims.** Comparisons (e.g. late vs on-time reviews, routes) are
  descriptive. A review can also be written before a late parcel arrives.
- **Multi-seller orders have a single delivery date** in the source, so a late
  second parcel may not be visible.
- **97% of customers in this dataset placed exactly one order** (see
  `sql/05_customer_segments.sql`). This is a structural fact about the
  dataset, not a modelling choice. It is why the platform's segments split
  repeat from one-time buyers first instead of scoring frequency in quintiles.
- Currency values are in Brazilian Real (BRL), the dataset's native
  currency, shown unconverted throughout.
