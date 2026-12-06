-- Business question: what's the headline size and health of the business
-- over the dataset window (2016-2018)?
--
-- Definitions (from olist-data-platform): GMV = sum(order_gross_value), items
-- + freight, all order statuses. Late = delivered on a calendar day after the
-- estimated delivery date; late rate = late / delivered orders.
--
-- Result (full dataset; all numbers in results/README.md):
--   99,441 orders, GMV R$ 15,843,553.24, avg order value R$ 160.58.
--   96,478 delivered orders (R$ 15,419,773.75); 6.77% of them arrived late.
--   14.69% of reviewed orders got a negative review (score <= 2).

select
    count(*)                                                          as total_orders,
    round(sum(order_gross_value), 2)                                  as total_gmv,
    round(avg(order_gross_value), 2)                                  as avg_order_value,
    count(*) filter (where is_delivered)                              as delivered_orders,
    round(sum(order_gross_value) filter (where is_delivered), 2)      as delivered_gmv,
    round(100.0 * count(*) filter (where is_late_delivery)
          / count(*) filter (where is_delivered), 2)                  as pct_late_of_delivered,
    round(100.0 * count(*) filter (where is_negative_review)
          / count(review_score), 2)                                   as pct_negative_of_reviewed
from main_marts.mart_orders;
