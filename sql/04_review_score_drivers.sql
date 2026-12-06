-- Business question: how much does late delivery hurt review scores? And is
-- the damage concentrated in a few chronically late sellers?
--
-- Result: late delivery is the strongest driver of review score measured here.
--   On time: 4.29 avg, 9.27% negative (score <= 2). Late: 2.27 avg, 62.40%
--   negative, 6.7x the on-time negative rate.
--   But chronically late sellers are rare once sample size is respected: 97
--   sellers run 50%+ late, and only 6 of them have 5+ deliveries. Earlier
--   versions of this analysis counted 250 such sellers. Half had no delivered
--   orders at all and were bucketed as 50%+ by mistake, and same-day
--   deliveries were counted late.

select
    case when is_late_delivery then 'late' else 'on time' end    as delivery,
    count(*)                                                      as n_orders,
    round(avg(review_score), 2)                                   as avg_review_score,
    round(100.0 * count(*) filter (where is_negative_review) / count(*), 2) as pct_negative_review
from main_marts.mart_orders
where is_delivered and review_score is not null
group by 1
order by 1 desc;

-- Sellers bucketed by their own late rate. Sellers with no delivered orders
-- get their own bucket (their late rate is undefined, not 50%+), and the
-- count with >= 5 deliveries shows how many rates rest on a real sample.
select
    case
        when late_delivery_pct is null then 'no deliveries'
        when late_delivery_pct = 0     then '0%'
        when late_delivery_pct < 10    then '0-10%'
        when late_delivery_pct < 25    then '10-25%'
        when late_delivery_pct < 50    then '25-50%'
        else '50%+'
    end                                                                as seller_late_bucket,
    count(*)                                                           as n_sellers,
    count(*) filter (where delivered_orders >= 5)                      as n_sellers_5plus_deliveries,
    round(sum(gross_revenue), 2)                                       as revenue,
    round(100.0 * sum(gross_revenue) / sum(sum(gross_revenue)) over (), 2) as pct_of_revenue
from main_marts.mart_seller_performance
group by 1
order by min(coalesce(late_delivery_pct, -1));
