**Part 3 of 6 in the [Olist data portfolio](https://guiarpi.github.io/olist-portfolio/)** · [Platform](https://github.com/guiarpi/olist-data-platform) → [Governance](https://github.com/guiarpi/olist-data-governance) → **Business case** → [Product analytics](https://github.com/guiarpi/olist-product-analytics) → Power BI (in progress) → [Overview](https://guiarpi.github.io/olist-portfolio/)

# olist-business-case

A consulting-style case study: advising Olist, a Brazilian e-commerce marketplace,
on seller growth strategy, using the marts built by
[olist-data-platform](https://github.com/guiarpi/olist-data-platform).
It is delivered as a business document set rather than a notebook:
- an executive summary
- a findings deck
- an interactive dashboard
- documented SQL
- a recommendation matrix
- a KPI framework

Every number in every document is generated from the SQL in `sql/`, so nothing is
typed in by hand.

## The scenario

*You are a data analyst hired by Olist to advise on seller growth strategy.
Identify which sellers drive revenue, what's driving late deliveries and bad
reviews, and recommend what to do.*

## Headline findings

- **43% of sellers never build a track record.** 1,329 of 3,095 sellers (42.94%)
  have fewer than 5 delivered orders, and 535 sold exactly once. This isn't only
  newcomers: 33.8% of sellers who joined before 2018 never reached 5 either.
  Activation, not seller quality, is the bigger seller-side problem.
- **Revenue rests on a few sellers.** The top 5% bring 52.39% of GMV and the top
  20% bring 82.06%. The 210 sellers with 100+ deliveries bring 52.10%.
- **Late delivery is the biggest lever on reviews.** On-time orders average a 4.29
  review score and late ones 2.27. Negative reviews go from 9.27% to 62.40%.
- **Lateness follows the route, not the seller.** São Paulo sellers are 4.66% late
  inside SP but 14.17% late to Rio and 12.90% to Bahia, while Rio sellers
  delivering in Rio are 4.77% late.
- **Problem sellers are few once you require evidence.** Only 111 sellers with at
  least 5 deliveries are at risk (23.55% late), and they bring 3.11% of revenue.
- **97% of customers buy once, good experience or not.** Only 1.26% order again
  within 90 days, and a negative first review barely changes that (2.80% vs 3.03%).
  Better delivery alone won't create repeat buyers.

Definitions:
- **GMV** = items + freight, all order statuses.
- **Late** = delivered on a day after the estimated date. 6.77% of delivered
  orders are late.
- Full metric definitions are in the
  [platform README](https://github.com/guiarpi/olist-data-platform#metric-definitions).

## What's in the repo

```
olist-business-case/
├── sql/                         # 6 queries, each opening with its business question
├── results/                     # query output (CSV) + README.md with every table
├── scripts/
│   ├── run_analysis.py          # runs every statement in sql/ → results/
│   ├── build_dashboard.py       # results → deck/dashboard.html + results/summary.json
│   ├── build_deck.js            # results → deck/findings_deck.pptx
│   ├── build_summary.js         # results → docs/executive_summary.docx
│   └── vendor/                  # Chart.js 4.5.1 (MIT), inlined into the dashboard
├── deck/
│   ├── findings_deck.pptx       # 11 slides, native charts, speaker notes
│   └── dashboard.html           # single-file interactive dashboard
└── docs/
    ├── requirements.md          # business questions, method, data quality, caveats
    ├── executive_summary.docx   # one page, business language
    ├── recommendation_matrix.md # 8 actions ranked by effort vs impact
    └── kpi_framework.md         # what to track next, with baselines
```

## Interactive dashboard

**[Open the live dashboard](https://guiarpi.github.io/olist-business-case/deck/dashboard.html)**

[![Dashboard preview: KPI cards, revenue by seller tier and seller activation](docs/img/dashboard.png)](https://guiarpi.github.io/olist-business-case/deck/dashboard.html)

`deck/dashboard.html` is one file with Chart.js inlined. It needs no server, no
install and no internet connection: download it and open it in a browser.

It has:
- 6 KPI cards
- 8 charts: revenue by seller tier, seller activation, seller risk status, customer
  segments, late rate by route and by customer state, negative reviews on time vs
  late, order frequency
- a sortable, filterable table of all 3,095 sellers

It was built as HTML rather than Tableau so anyone can open it without a license.
The Power BI version of this analysis is planned as a separate repo.

## Reproducing the analysis

Requires a built [olist-data-platform](https://github.com/guiarpi/olist-data-platform)
checkout. By default the scripts look for it next to this repo
(`../olist-data-platform/data/olist.duckdb`). Set `OLIST_DB_PATH` or pass `--db` to
point somewhere else.

```bash
pip install -r requirements.txt
python scripts/run_analysis.py     # sql/*.sql → results/*.csv + results/README.md
python scripts/build_dashboard.py  # → deck/dashboard.html + results/summary.json

npm install
npm run build                      # → deck/findings_deck.pptx + docs/executive_summary.docx
```

Each `.sql` file also runs on its own in any DuckDB client pointed at that database.
The queries read `main_marts.mart_orders`, `main_marts.mart_seller_performance` and
`main_marts.mart_customer_segments`. The route analysis also reads two staging views
(`main_staging.stg_order_items`, `main_staging.stg_sellers`), because the order mart
doesn't carry the seller's state.

## A note on data quality

Six issues were found and fixed at the source while producing this analysis, before
the results were final.

First pass:
1. A cartesian join inflated seller revenue by roughly 2000x.
2. An inverted RFM score labelled the least valuable customers "champions".

Audit pass:
3. RFM frequency was scored with quintiles on a column where 97% of values tie, so
   segments were arbitrary.
4. Same-day deliveries were counted late because a timestamp was compared with a
   midnight estimate. The late rate moved from 8.11% to 6.77%.
5. Sellers with 1–3 orders were judged on rates from 1–3 orders. At-risk now
   requires at least 5 deliveries, which took the count from 545 to 111.
6. A query counted 125 sellers with no deliveries as "50%+ late", which made the
   first version's top recommendation ("enforce SLAs on 250 sellers") wrong.

Each fix has a test that guards it in olist-data-platform. The full story, with
before and after numbers, is in [docs/requirements.md](docs/requirements.md). The
[governance repo](https://github.com/guiarpi/olist-data-governance) now enforces the
mart contracts and business rules in CI, so issues like these fail the build.

## What this demonstrates

- Turning business questions into analysis, and analysis into a ranked plan of
  action with KPIs to track it.
- Communication for non-technical readers: a one-page summary, a deck with a
  talk track, and a dashboard.
- Skepticism toward your own numbers: checking findings against the data,
  catching upstream bugs, and saying so.
- Reproducibility: one command regenerates every number, so documents can't drift
  from the SQL.

## Roadmap

- Confidence intervals (Wilson) on seller and route late rates, plus significance
  tests on the headline gaps.
- A regression of review score on lateness with controls (route, category, freight,
  number of sellers), to move from "biggest lever found" to an effect size.
- Size recommendations in R$ (for example, revenue at stake per lane or per
  activated seller).
- CI that reruns the analysis on the platform's sample data and fails if documents
  drift from the SQL output.

## Olist portfolio

| Part | Repo | What it is |
|---|---|---|
| 1 | [olist-data-platform](https://github.com/guiarpi/olist-data-platform) | ELT pipeline and dbt project (DuckDB) that builds the marts |
| 2 | [olist-data-governance](https://github.com/guiarpi/olist-data-governance) | Data contracts enforced in CI, generated dictionary, quality scorecard, LGPD privacy notes |
| 3 | **olist-business-case** (this repo) | Seller growth case study: SQL, deck, executive summary, [live dashboard](https://guiarpi.github.io/olist-business-case/deck/dashboard.html) |
| 4 | [olist-product-analytics](https://github.com/guiarpi/olist-product-analytics) | Segmentation, engagement, A/B test design, regional delivery |
| 5 | Power BI dashboard | Power BI dashboard on the same marts (in progress) |
| 6 | [olist-portfolio](https://github.com/guiarpi/olist-portfolio) | [Landing page](https://guiarpi.github.io/olist-portfolio/): how the projects connect and what they found |

## License

Code: MIT (see [LICENSE](LICENSE)). The Olist dataset and data derived from it are under the dataset's license,
[CC BY-NC-SA 4.0](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce).
