-- Business question: what's the headline size and health of the business
-- over the dataset window (2016-2018)?
--
-- Result (run against the full dataset):
--   total_orders = 99,441
--   total_gmv    = R$ 15,843,553.24
--   avg_order_value = R$ 160.58
--   pct_late (of delivered orders) = 8.11%

select
    count(*)                                                   as total_orders,
    round(sum(order_gross_value), 2)                           as total_gmv,
    round(avg(order_gross_value), 2)                            as avg_order_value,
    round(
        100.0 * sum(case when is_late_delivery then 1 else 0 end)
        / nullif(sum(case when is_delivered then 1 else 0 end), 0),
        2
    )                                                            as pct_late_of_delivered
from main_marts.mart_orders;
