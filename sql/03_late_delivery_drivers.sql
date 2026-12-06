-- Business question: what drives late delivery: individual sellers,
-- geography, or order complexity (several sellers on one order)?
--
-- Result: geography, specifically interstate routes out of Sao Paulo.
--   Customers in RJ (12.11% late) and BA (12.16%) see ~2.7x Sao Paulo's rate
--   (4.49%); ES is 10.73%.
--   Interstate deliveries run 8.09% late vs 4.52% within a state. The same SP
--   sellers deliver 4.66% late inside SP but 14.17% late to RJ and 12.90% to
--   BA, while RJ -> RJ is only 4.77%. The gap follows the route, not the seller.
--   Multi-seller orders are rarely late (1.07% for 2 sellers) but score badly
--   (2.89 avg review, 2.90 even when on time), so the problem is the
--   split-order experience, not timing. One order-level delivery date may also
--   hide a late second parcel. 3+ seller orders are too few (59) to read.

-- Late rate by customer state (top 10 by order volume)
select
    customer_state,
    count(*)                                                                  as n_orders,
    round(100.0 * count(*) filter (where is_late_delivery)
          / count(*) filter (where is_delivered), 2)                          as pct_late,
    round(avg(review_score), 2)                                               as avg_review_score
from main_marts.mart_orders
where customer_state is not null
group by 1
order by n_orders desc
limit 10;

-- Route: seller state -> customer state, single-seller delivered orders.
-- mart_orders carries no seller (an order can have several), so the seller's
-- state comes from the platform's staging views; multi-seller orders (~1.3%)
-- are excluded because they have no single origin.
with order_seller_state as (
    select distinct i.order_id, s.state as seller_state
    from main_staging.stg_order_items i
    join main_staging.stg_sellers s using (seller_id)
),
single_origin as (
    select order_id, any_value(seller_state) as seller_state
    from order_seller_state
    group by 1
    having count(*) = 1
),
routes as (
    select o.*, so.seller_state
    from main_marts.mart_orders o
    join single_origin so using (order_id)
    where o.is_delivered
)
select
    case when seller_state = customer_state then 'same state' else 'interstate' end as route_type,
    count(*)                                                       as delivered_orders,
    round(100.0 * count(*) filter (where is_late_delivery) / count(*), 2) as pct_late,
    round(avg(review_score), 2)                                    as avg_review_score
from routes
group by 1
order by 1;

-- Busiest routes (>= 1,000 delivered orders, plus same-state RJ and BA for comparison)
with order_seller_state as (
    select distinct i.order_id, s.state as seller_state
    from main_staging.stg_order_items i
    join main_staging.stg_sellers s using (seller_id)
),
single_origin as (
    select order_id, any_value(seller_state) as seller_state
    from order_seller_state group by 1 having count(*) = 1
),
routes as (
    select o.*, so.seller_state
    from main_marts.mart_orders o join single_origin so using (order_id)
    where o.is_delivered
)
select
    seller_state || ' -> ' || customer_state                       as route,
    count(*)                                                       as delivered_orders,
    round(100.0 * count(*) filter (where is_late_delivery) / count(*), 2) as pct_late
from routes
group by seller_state, customer_state
having count(*) >= 1000 or (seller_state, customer_state) in (('RJ', 'RJ'), ('BA', 'BA'))
order by delivered_orders desc;

-- Late delivery and review score by number of distinct sellers on the order
select
    seller_count,
    count(*)                                                                  as n_orders,
    round(100.0 * count(*) filter (where is_late_delivery)
          / count(*) filter (where is_delivered), 2)                          as pct_late,
    round(avg(review_score), 2)                                               as avg_review_score,
    round(avg(review_score) filter (where is_delivered and not is_late_delivery), 2) as avg_review_on_time_only
from main_marts.mart_orders
where seller_count is not null
group by 1
order by 1;
