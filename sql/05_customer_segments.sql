-- Business question: what does the customer base look like through an RFM
-- lens, and what does that imply about retention vs. acquisition priorities?
--
-- Result: champions average R$311.87 spend and 102 days since last order --
-- the highest-value, most recently active segment, as the label should
-- imply. at_risk (24,952 customers, the single largest segment) and lost
-- customers show 492 and 344 days since last order respectively, with
-- still-meaningful average spend (R$166.02 and R$163.93) -- these are not
-- low-value customers who churned, they're decent-value customers who
-- simply haven't been given a reason to come back.
--
-- The frequency distribution below is the more structurally important
-- finding: 97.00% of customers placed exactly one order in this dataset.
-- "Frequency" as an RFM dimension barely discriminates anyone here --
-- almost the entire customer base sits in the bottom frequency bucket by
-- construction. This is a business fact, not a data issue: Olist's
-- customer base in this window looks like a largely one-time-purchase
-- marketplace, which should shift the growth conversation from "retain
-- existing customers" toward "convert more first-time buyers into a
-- second order" -- a fundamentally different problem with different levers
-- (post-purchase experience, delivery reliability, targeted second-order
-- incentives) than classic loyalty/retention programs.

select
    customer_segment,
    count(*)                          as n_customers,
    round(sum(monetary_value), 2)     as total_spend,
    round(avg(monetary_value), 2)     as avg_spend,
    round(avg(recency_days), 0)       as avg_recency_days,
    round(avg(frequency), 2)          as avg_frequency,
    round(avg(avg_review_score), 2)   as avg_review_score
from main_marts.mart_customer_segments
group by 1
order by avg_spend desc;

-- Frequency distribution: how repeat-heavy (or not) is this customer base?
select
    frequency,
    count(*)                                             as n_customers,
    round(100.0 * count(*) / sum(count(*)) over (), 2)   as pct_of_customers
from main_marts.mart_customer_segments
group by 1
order by 1;
