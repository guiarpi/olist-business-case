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

## Analytical approach

All analysis runs directly against the `mart_orders`, `mart_seller_performance`,
and `mart_customer_segments` tables produced by
[`olist-data-platform`](https://github.com/guiarpi/olist-data-platform) — no
new data modeling happens in this repo, only SQL analysis on top of the
existing marts. Every number in the executive summary and deck traces back
to a query in `sql/`.

Method, per question:
- **Revenue concentration**: group sellers by `revenue_tier`, compute % of
  total revenue by tier; separately rank sellers by revenue and check what
  share of revenue the top 20% and top 5% (by seller count) generate.
- **At-risk sellers**: compare `is_at_risk = true` vs `false` sellers on
  revenue share, average late-delivery rate, and average review score.
- **Late delivery drivers**: cross late-delivery rate against customer
  state, seller state, and number of distinct sellers on the order
  (single- vs multi-seller orders).
- **Review score impact**: compare average review score and % negative
  reviews (score ≤ 2) between on-time and late orders, directly.
- **RFM segmentation**: read the segment distribution from
  `mart_customer_segments` and check the frequency distribution
  specifically, since a highly repeat-heavy or one-time-heavy customer base
  changes what "loyalty" even means for this business.

## Assumptions and caveats

- **Static historical dataset (2016–2018)**. All findings describe what
  happened in that window; no claim is made about current Olist operations
  or whether these dynamics still hold today.
- **A data quality bug was found and fixed during this analysis**: the
  `mart_seller_performance` model had a cartesian-join bug inflating seller
  revenue by roughly 2000x, and `mart_customer_segments` had an inverted RFM
  scoring direction that mislabeled "champions" as the *lowest*-spending
  customers. Both were fixed at the source in `olist-data-platform` before
  any number in this analysis was finalized — see that repo's commit
  history for the fix and the regression tests added to prevent recurrence.
  This is disclosed here deliberately: a real analyst catches this kind of
  thing before publishing a recommendation deck, not after.
- **`review_score` reflects the most recent review per order** where an
  order received more than one (handled upstream in
  `int_orders_enriched`/`int_seller_performance`).
- **97% of customers in this dataset placed exactly one order** (see
  `sql/05_customer_segments.sql`). This is a structural fact about the
  dataset, not a modeling choice — it materially limits how much the
  "frequency" dimension of RFM can discriminate between customers, and it
  shapes the acquisition-vs-retention recommendation in the executive
  summary.
- Currency values are in Brazilian Real (BRL), the dataset's native
  currency, shown unconverted throughout.
