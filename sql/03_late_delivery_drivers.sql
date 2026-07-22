-- Business question: what actually drives late delivery -- seller
-- performance, geography, or order complexity (multiple sellers)?
--
-- Result:
--   Geography matters a lot: among the top-10 states by order volume,
--   customer late-delivery rate ranges from 5.0% (PR) to 14.04% (BA), with
--   RJ at 13.47% -- nearly 2.5x SP's 5.89%, despite RJ being the
--   second-largest state by volume. This isn't a small effect.
--
--   Seller-side geography shows the same pattern from the other direction:
--   sellers based in RJ average a 10.44% late rate vs. 9.54% for SP
--   sellers (the largest seller base, $10.2M of the $15.8M total revenue)
--   and lower rates elsewhere (BA sellers actually perform well at 4.66%,
--   despite BA *customers* seeing the worst late rate -- meaning BA's late
--   deliveries are being caused by sellers shipping *into* BA, not by BA
--   sellers themselves).
--
--   Multi-seller orders are surprisingly *less* likely to be late (1.48%
--   for 2-seller orders vs. 8.20% for single-seller orders) but rate worse
--   on reviews (avg score 2.89 vs. 4.12) -- the complexity of receiving
--   items from multiple sellers on one order appears to hurt the
--   experience independent of delivery timing (e.g. partial shipments,
--   confusing multi-package deliveries).

-- Late delivery rate by customer state (top 10 by order volume)
select
    customer_state,
    count(*) as n_orders,
    round(
        100.0 * sum(case when is_late_delivery then 1 else 0 end)
        / nullif(sum(case when is_delivered then 1 else 0 end), 0),
        2
    ) as pct_late,
    round(avg(review_score), 2) as avg_review_score
from main_marts.mart_orders
where customer_state is not null
group by 1
order by n_orders desc
limit 10;

-- Late delivery rate by seller state (top 10 by seller count)
select
    seller_state,
    count(*)                          as n_sellers,
    round(avg(late_delivery_pct), 2)  as avg_late_delivery_pct,
    round(sum(gross_revenue), 2)      as revenue
from main_marts.mart_seller_performance
group by 1
order by n_sellers desc
limit 10;

-- Late delivery and review score by number of distinct sellers on the order
select
    seller_count,
    count(*) as n_orders,
    round(
        100.0 * sum(case when is_late_delivery then 1 else 0 end)
        / nullif(sum(case when is_delivered then 1 else 0 end), 0),
        2
    ) as pct_late,
    round(avg(review_score), 2) as avg_review_score
from main_marts.mart_orders
where seller_count is not null
group by 1
order by 1;
