-- Business question: how many sellers ever build a real track record on the
-- platform, and is the shortfall just new sellers who haven't had time yet?
--
-- Result: most sellers never build a track record.
--   1,329 sellers (42.94%) have fewer than 5 delivered orders; 535 delivered
--   exactly one and 125 none. Together they bring 4.23% of revenue, while the
--   210 sellers with 100+ deliveries bring 52.10%.
--   Not just timing: of the 1,811 sellers who joined before 2018, 612 (33.8%)
--   still never reached 5 deliveries.

-- Delivered-order history across the seller base
select
    case
        when delivered_orders = 0  then '0'
        when delivered_orders = 1  then '1'
        when delivered_orders < 5  then '2-4'
        when delivered_orders < 20 then '5-19'
        when delivered_orders < 100 then '20-99'
        else '100+'
    end                                                                     as delivered_orders_band,
    count(*)                                                                as n_sellers,
    round(100.0 * count(*) / sum(count(*)) over (), 2)                      as pct_of_sellers,
    round(100.0 * sum(gross_revenue) / sum(sum(gross_revenue)) over (), 2) as pct_of_revenue
from main_marts.mart_seller_performance
group by 1
order by min(delivered_orders);

-- By the quarter of the seller's first sale: sellers who joined in 2017 had
-- 8+ months to reach 5 deliveries before the data ends (deliveries run to
-- late August 2018), so their shortfall isn't a timing artefact.
select
    date_trunc('quarter', first_sale_at)::date                              as first_sale_quarter,
    count(*)                                                                as n_sellers,
    round(100.0 * count(*) filter (where delivered_orders < 5) / count(*), 1) as pct_below_5_deliveries,
    median(delivered_orders)                                                as median_delivered_orders
from main_marts.mart_seller_performance
group by 1
order by 1;

-- Sellers who joined before 2018: the clean comparison
select
    count(*)                                                                as sellers_joined_before_2018,
    count(*) filter (where delivered_orders < 5)                            as below_5_deliveries,
    round(100.0 * count(*) filter (where delivered_orders < 5) / count(*), 1) as pct_below_5_deliveries
from main_marts.mart_seller_performance
where first_sale_at < timestamp '2018-01-01';
