-- Business question: which seller segments generate the most revenue, and
-- how concentrated is that revenue? Are at-risk sellers a material share
-- of the business or a manageable long tail?
--
-- Result:
--   Revenue by tier: gold 37.47% (304 sellers), platinum 32.24% (50
--   sellers), silver 26.81% (1,191 sellers), bronze 3.48% (1,550 sellers).
--   Platinum sellers are only 1.6% of the seller base but nearly a third
--   of revenue -- gold, the second tier, actually edges it out on total
--   revenue share because there are 6x more gold sellers.
--
--   Revenue concentration: the top 20% of sellers by revenue generate
--   82.06% of total GMV; the top 5% alone generate 52.39%.
--
--   At-risk sellers (poor reviews or high late-delivery rate): 545 sellers
--   (17.6% of the seller base) but only 5.98% of revenue. Their average
--   late-delivery rate is 34.35% vs. 3.92% for everyone else, and average
--   review score is 2.62 vs. 4.29. This is a long tail, not a core-revenue
--   problem -- but it's actively dragging down the platform's average
--   review score and customer experience disproportionately to its
--   revenue contribution.

-- Revenue and quality by seller tier
select
    revenue_tier,
    count(*)                                                    as n_sellers,
    round(sum(gross_revenue), 2)                                as total_revenue,
    round(100.0 * sum(gross_revenue) / sum(sum(gross_revenue)) over (), 2) as pct_of_revenue,
    round(100.0 * count(*) / sum(count(*)) over (), 2)          as pct_of_sellers,
    round(avg(avg_review_score), 2)                             as avg_review_score,
    round(avg(late_delivery_pct), 2)                            as avg_late_delivery_pct,
    sum(case when is_at_risk then 1 else 0 end)                 as n_at_risk
from main_marts.mart_seller_performance
group by 1
order by total_revenue desc;

-- Revenue concentration (top 20% / top 5% of sellers by revenue)
with ranked as (
    select
        seller_id,
        gross_revenue,
        row_number() over (order by gross_revenue desc) as rnk,
        count(*) over ()                                as n_total
    from main_marts.mart_seller_performance
)
select
    round(100.0 * sum(case when rnk <= n_total * 0.20 then gross_revenue else 0 end)
          / sum(gross_revenue), 2)                              as pct_revenue_top20pct_sellers,
    round(100.0 * sum(case when rnk <= n_total * 0.05 then gross_revenue else 0 end)
          / sum(gross_revenue), 2)                              as pct_revenue_top5pct_sellers
from ranked;

-- At-risk vs. healthy sellers: revenue contribution and quality gap
select
    is_at_risk,
    count(*)                                                    as n_sellers,
    round(100.0 * count(*) / sum(count(*)) over (), 2)          as pct_of_sellers,
    round(sum(gross_revenue), 2)                                as total_revenue,
    round(100.0 * sum(gross_revenue) / sum(sum(gross_revenue)) over (), 2) as pct_of_revenue,
    round(avg(late_delivery_pct), 2)                            as avg_late_delivery_pct,
    round(avg(avg_review_score), 2)                             as avg_review_score
from main_marts.mart_seller_performance
group by 1;
