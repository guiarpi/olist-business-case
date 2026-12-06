-- Business question: what does the customer base look like through an RFM
-- lens, and what does that imply for retention vs. second-order conversion?
--
-- Result: 97.00% of customers placed exactly one order.
--   Segments (repeat buyers first, then one-time buyers by recency and spend):
--   recent_one_time 36,141 (avg R$ 164), lost 22,570 (R$ 73), cooling_one_time
--   18,064 (R$ 151), lapsed_high_value 13,782 (R$ 308, R$ 4.24M total spend),
--   and only 2,801 repeat buyers: champions 1,201, at_risk 992, loyal 608.
--   Second-order conversion: 2.28% of customers ordered again within 90 days
--   (1.26% excluding same-day split checkouts); median 35 days to a second order.
--   A negative first review barely changes this (2.80% vs 3.03% after a
--   positive one): low repeat purchase is structural, not mainly a reaction
--   to a bad first experience.

select
    customer_segment,
    count(*)                                                    as n_customers,
    round(100.0 * count(*) / sum(count(*)) over (), 2)          as pct_customers,
    round(sum(monetary_value), 2)                               as total_spend,
    round(avg(monetary_value), 2)                               as avg_spend,
    round(avg(recency_days))                                    as avg_recency_days,
    round(avg(frequency), 2)                                    as avg_orders
from main_marts.mart_customer_segments
group by 1
order by n_customers desc;

-- Frequency distribution
select
    frequency,
    count(*)                                                    as n_customers,
    round(100.0 * count(*) / sum(count(*)) over (), 2)          as pct_of_customers
from main_marts.mart_customer_segments
group by 1
order by 1;

-- Second-order conversion. Only customers whose first delivered order is at
-- least 90 days before the last order date can have a full 90-day window.
-- Same-day "second orders" are mostly split checkouts, so they're shown separately.
with ordered as (
    select
        customer_unique_id,
        ordered_at,
        row_number() over (partition by customer_unique_id order by ordered_at, order_id) as n
    from main_marts.mart_orders
    where is_delivered
),
firsts as (
    select
        customer_unique_id,
        max(ordered_at) filter (where n = 1) as first_at,
        max(ordered_at) filter (where n = 2) as second_at
    from ordered
    group by 1
),
eligible as (
    select *
    from firsts
    where first_at <= (select max(ordered_at) from ordered) - interval 90 day
)
select
    count(*)                                                                         as customers_with_90d_window,
    round(100.0 * count(*) filter (where datediff('day', first_at, second_at) <= 90) / count(*), 2) as pct_second_order_within_90d,
    round(100.0 * count(*) filter (where datediff('day', first_at, second_at) between 1 and 90) / count(*), 2) as pct_excl_same_day,
    round(median(datediff('day', first_at, second_at)) filter (where second_at is not null)) as median_days_to_second_order
from eligible;

-- Does a bad first experience reduce the chance of a second order?
-- (first order's review, among customers who reviewed it)
with ranked as (
    select
        customer_unique_id, review_score,
        row_number() over (partition by customer_unique_id order by ordered_at, order_id) as n,
        count(*) over (partition by customer_unique_id)                                 as orders
    from main_marts.mart_orders
    where is_delivered
)
select
    case when review_score <= 2 then 'negative (1-2)' when review_score = 3 then 'neutral (3)' else 'positive (4-5)' end as first_order_review,
    count(*)                                                    as customers,
    round(100.0 * count(*) filter (where orders >= 2) / count(*), 2) as pct_placed_second_order
from ranked
where n = 1 and review_score is not null
group by 1
order by 1;
