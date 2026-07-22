# olist-business-case

A structured business analysis case study: advising Olist (a Brazilian
e-commerce marketplace) on seller growth strategy, using the marts produced
by [`olist-data-platform`](https://github.com/guiarpi/olist-data-platform).
Delivered as a business document set, not a notebook — an executive summary,
a findings deck, documented SQL, a recommendation matrix, and a KPI
framework.

## The scenario

*You are a data analyst hired by Olist to advise on seller growth strategy.
Identify which seller segments are most profitable, what's driving late
deliveries and bad reviews, and produce recommendations.*

## Headline findings

- **Revenue is highly concentrated**: the top 5% of sellers generate 52.39%
  of GMV; the top 20% generate 82.06%.
- **Late delivery is the single biggest lever on review score** found in
  this analysis: 4.29 avg review score on-time vs. 2.57 late — a 5.9x jump
  in negative reviews (9.22% → 54.05%).
- **The problem is concentrated, not diffuse**: 250 sellers (8% of the
  base) run a 50%+ late-delivery rate and average a 2.15 review score, but
  contribute only 1% of revenue — a high-impact, low-cost fix.
- **Geography matters**: Rio de Janeiro and Bahia run late-delivery rates
  2-2.5x São Paulo's, despite RJ being the second-largest state by volume.
- **97% of customers placed exactly one order.** Classic retention/loyalty
  framing doesn't fit this business — the bigger lever is converting
  first-time buyers into a second purchase.

## Repo structure

```
olist-business-case/
├── docs/
│   ├── requirements.md          # business questions, method, assumptions
│   ├── executive_summary.docx   # 1-page summary, business language
│   ├── recommendation_matrix.md # 8 actions ranked by effort vs. impact
│   └── kpi_framework.md         # what to track going forward, and why
├── sql/
│   ├── 01_overview.sql
│   ├── 02_seller_profitability.sql
│   ├── 03_late_delivery_drivers.sql
│   ├── 04_review_score_drivers.sql
│   └── 05_customer_segments.sql
└── deck/
    ├── findings_deck.pptx       # 10-slide insight-led findings deck
    └── dashboard.html           # interactive HTML dashboard (see below)
```

## Interactive dashboard

`deck/dashboard.html` is a self-contained, offline-capable dashboard built
on the same corrected mart data: 6 KPI cards, 6 charts (seller revenue by
tier, at-risk vs. healthy sellers, late delivery by state, review score
impact, RFM segment spend, order frequency), and a sortable/filterable
detail table over all 3,095 sellers. No server, build step, or install
required — download the file and open it in any browser.

Built as an HTML dashboard rather than a Tableau workbook deliberately:
Tableau requires a licensed desktop app to author or view (`.twbx` isn't
renderable or verifiable in a sandboxed/CI environment), where this is one
file, viewable by anyone, and publishable via GitHub Pages. See the repo's
git history for the note on why Tableau was considered and set aside for
this particular deliverable.

Every SQL file opens with the business question it answers and a comment
documenting the actual result, so the analysis is auditable without
re-running anything — though re-running it is one command (see below).

## Reproducing the analysis

```bash
# Requires a built olist-data-platform checkout (its DuckDB file)
python3 -c "
import duckdb
con = duckdb.connect('/path/to/olist-data-platform/data/olist.duckdb', read_only=True)
print(con.execute(open('sql/01_overview.sql').read().split(';')[0]).df())
"
```

Or open each `.sql` file directly in any DuckDB client pointed at that
database — every query runs against `main_marts.mart_orders`,
`main_marts.mart_seller_performance`, and `main_marts.mart_customer_segments`.

## A note on data quality

Two real bugs were found and fixed in `olist-data-platform` while producing
this analysis — not after:

1. A cartesian-join bug in `int_seller_performance.sql` had inflated seller
   revenue by roughly 2000x (one seller's true R$235,540 in revenue was
   reported as R$467 million).
2. An inverted RFM scoring direction in `mart_customer_segments.sql` had
   labeled the *lowest*-spending, most-dormant customers as "champions."

Both are disclosed in full in [`docs/requirements.md`](docs/requirements.md),
with the fix and new regression tests in `olist-data-platform`'s commit
history. This is deliberate: a real analyst catches this before publishing
a recommendation deck, not after — and the numbers in this repo's every
document reflect the corrected data.

## What this demonstrates

- Translating business questions into analytical work — the core BA skill —
  not just running queries for their own sake.
- Structuring communication for non-technical stakeholders: an executive
  summary and slide deck, not a wall of SQL output.
- Skepticism toward your own numbers: verifying findings against ground
  truth before publishing them, and catching (then fixing and disclosing)
  real upstream data quality bugs along the way.
- Effort-vs-impact prioritization and a forward-looking KPI framework, not
  just a static findings report.

## Related

- [`olist-data-platform`](https://github.com/guiarpi/olist-data-platform) —
  the ELT pipeline and dbt project this analysis runs on.
- [`olist-data-governance`](https://github.com/guiarpi/olist-data-governance) —
  the governance layer (data dictionary, contracts, quality scorecard) for
  the same marts.
