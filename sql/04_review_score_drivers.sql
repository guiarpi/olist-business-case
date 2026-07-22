-- Business question: how much does late delivery actually hurt review
-- scores? Worth fixing, or noise?
--
-- Result: it's not noise. On-time orders average a 4.29 review score with
-- a 9.22% negative-review rate (score <= 2). Late orders average 2.57 --
-- nearly two full points lower -- with a 54.05% negative-review rate,
-- roughly 5.9x higher. Late delivery is very plausibly the single largest
-- lever on review score of anything measured in this analysis.

select
    is_late_delivery,
    count(*)                                                     as n_orders,
    round(avg(review_score), 2)                                  as avg_review_score,
    round(100.0 * sum(case when is_negative_review then 1 else 0 end)
          / count(*), 2)                                          as pct_negative_review
from main_marts.mart_orders
where is_delivered = true and review_score is not null
group by 1;

-- Same relationship, cut by seller-level late-delivery rate rather than
-- order-level lateness -- confirms it's not just one bad order dragging a
-- seller's average down; sellers who are chronically late average much
-- worse reviews across their whole book of business.
select
    case
        when late_delivery_pct = 0 then '0%'
        when late_delivery_pct < 10 then '0-10%'
        when late_delivery_pct < 25 then '10-25%'
        when late_delivery_pct < 50 then '25-50%'
        else '50%+'
    end as seller_late_bucket,
    count(*)                          as n_sellers,
    round(sum(gross_revenue), 2)      as revenue,
    round(avg(avg_review_score), 2)   as avg_review_score
from main_marts.mart_seller_performance
group by 1
order by min(late_delivery_pct);
