-- Business question: which seller segments generate the most revenue, how
-- concentrated is that revenue, and are underperforming sellers a material
-- share of the business?
--
-- Rates are ORDER-WEIGHTED (sum of late / sum of delivered across the group),
-- not averages of per-seller averages, so a seller with 1 order doesn't count
-- as much as a seller with 1,000.
--
-- Result:
--   Tiers: gold 37.47% of revenue (304 sellers), platinum 32.24% (50), silver
--   26.81% (1,191), bronze 3.48% (1,550). Late rates are similar across tiers
--   (5.86%-7.15%): lateness isn't a small-seller problem.
--   Concentration: top 20% of sellers = 82.06% of revenue; top 5% = 52.39%.
--   Risk status: 111 at-risk sellers (3.59% of sellers, 3.11% of revenue) run
--   a 23.55% late rate and a 3.18 avg review, vs 6.35% and 4.12 for the 1,655
--   healthy sellers (92.66% of revenue). A further 1,329 sellers (42.94%) have
--   fewer than 5 deliveries: too little history to judge (06_seller_activation.sql).

-- Revenue and quality by seller tier
select
    revenue_tier,
    count(*)                                                                as n_sellers,
    round(sum(gross_revenue), 2)                                            as total_revenue,
    round(100.0 * sum(gross_revenue) / sum(sum(gross_revenue)) over (), 2) as pct_of_revenue,
    round(100.0 * count(*) / sum(count(*)) over (), 2)                      as pct_of_sellers,
    round(100.0 * sum(late_deliveries) / sum(delivered_orders), 2)          as late_rate_pct,
    count(*) filter (where risk_status = 'at_risk')                         as n_at_risk,
    count(*) filter (where risk_status = 'insufficient_history')            as n_insufficient_history
from main_marts.mart_seller_performance
group by 1
order by total_revenue desc;

-- Revenue concentration (top 20% / top 5% of sellers by revenue)
with ranked as (
    select
        gross_revenue,
        row_number() over (order by gross_revenue desc, seller_id) as rnk,
        count(*) over ()                                           as n_total
    from main_marts.mart_seller_performance
)
select
    round(100.0 * sum(gross_revenue) filter (where rnk <= n_total * 0.20) / sum(gross_revenue), 2) as pct_revenue_top20pct_sellers,
    round(100.0 * sum(gross_revenue) filter (where rnk <= n_total * 0.05) / sum(gross_revenue), 2) as pct_revenue_top5pct_sellers
from ranked;

-- Seller risk status: revenue contribution and quality gap.
-- at_risk = >= 5 delivered orders AND (avg review < 3.0 OR late rate > 20%),
-- insufficient_history = fewer than 5 delivered orders (see 06_seller_activation.sql).
select
    risk_status,
    count(*)                                                                as n_sellers,
    round(100.0 * count(*) / sum(count(*)) over (), 2)                      as pct_of_sellers,
    round(100.0 * sum(gross_revenue) / sum(sum(gross_revenue)) over (), 2) as pct_of_revenue,
    round(100.0 * sum(late_deliveries) / sum(delivered_orders), 2)          as late_rate_pct,
    round(sum(avg_review_score * delivered_orders) filter (where avg_review_score is not null)
          / sum(delivered_orders) filter (where avg_review_score is not null), 2) as avg_review_weighted
from main_marts.mart_seller_performance
group by 1
order by n_sellers desc;
