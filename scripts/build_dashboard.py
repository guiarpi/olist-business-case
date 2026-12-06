"""
build_dashboard.py
------------------
Builds deck/dashboard.html: a single self-contained file (Chart.js and all data
inlined, works offline) from the results written by run_analysis.py, plus a
per-seller table queried from the marts.

Usage:
    python scripts/run_analysis.py      # first
    python scripts/build_dashboard.py [--db PATH]
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import os
from pathlib import Path

import duckdb
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RESULTS = ROOT / "results"
DEFAULT_DB = ROOT.parent / "olist-data-platform" / "data" / "olist.duckdb"
CHARTJS = (ROOT / "scripts" / "vendor" / "chart.umd.min.js").read_text()

ROUTES = ["SP -> SP", "SP -> PR", "SP -> MG", "SP -> RS", "SP -> SC", "SP -> ES", "SP -> BA", "SP -> RJ", "RJ -> RJ"]
REPEAT_SEGMENTS = {"champions", "loyal", "at_risk"}


def r(name: str) -> pd.DataFrame:
    return pd.read_csv(RESULTS / f"{name}.csv")


def records(df: pd.DataFrame) -> list[dict]:
    # NaN -> None so the JSON has nulls, never NaN (invalid JSON, renders "NaN" in the table)
    out = []
    for row in df.to_dict(orient="records"):
        out.append({k: (None if isinstance(v, float) and math.isnan(v) else v) for k, v in row.items()})
    return out


def build_data(db: str) -> dict:
    overview = r("01_overview_1").iloc[0]
    tiers = r("02_seller_profitability_1")
    conc = r("02_seller_profitability_2").iloc[0]
    risk = r("02_seller_profitability_3")
    states = r("03_late_delivery_drivers_1")
    route_type = r("03_late_delivery_drivers_2")
    routes = r("03_late_delivery_drivers_3")
    reviews = r("04_review_score_drivers_1")
    segments = r("05_customer_segments_1")
    freq = r("05_customer_segments_2")
    second = r("05_customer_segments_3").iloc[0]
    activation = r("06_seller_activation_1")
    pre2018 = r("06_seller_activation_3").iloc[0]

    con = duckdb.connect(db, read_only=True)
    sellers = con.sql("""
        select left(seller_id, 8) as seller, seller_state, revenue_tier, delivered_orders,
               round(gross_revenue, 2)::double as gross_revenue, late_delivery_pct,
               avg_review_score, risk_status
        from main_marts.mart_seller_performance
    """).df()
    con.close()

    on_time = reviews[reviews.delivery == "on time"].iloc[0]
    late = reviews[reviews.delivery == "late"].iloc[0]
    insufficient = risk[risk.risk_status == "insufficient_history"].iloc[0]
    at_risk = risk[risk.risk_status == "at_risk"].iloc[0]
    healthy = risk[risk.risk_status == "healthy"].iloc[0]
    sp = states[states.customer_state == "SP"].iloc[0]
    rj = states[states.customer_state == "RJ"].iloc[0]
    ba = states[states.customer_state == "BA"].iloc[0]
    rt = route_type.set_index("route_type")
    rmap = routes.set_index("route")
    one = freq[freq.frequency == 1].iloc[0]
    hundred = activation[activation.delivered_orders_band == "100+"].iloc[0]
    two_seller = r("03_late_delivery_drivers_4").set_index("seller_count").loc[2]
    single = r("03_late_delivery_drivers_4").set_index("seller_count").loc[1]
    lhv = segments[segments.customer_segment == "lapsed_high_value"].iloc[0]

    kpis = {
        "gmv": float(overview.total_gmv),
        "orders": int(overview.total_orders),
        "late": float(overview.pct_late_of_delivered),
        "review_gap": round(float(on_time.avg_review_score - late.avg_review_score), 2),
        "top5": float(conc.pct_revenue_top5pct_sellers),
        "insufficient_pct": float(insufficient.pct_of_sellers),
    }
    insights = {
        "tier": f"Gold ({int(tiers.set_index('revenue_tier').loc['gold'].n_sellers)} sellers) brings more revenue than "
                f"platinum ({int(tiers.set_index('revenue_tier').loc['platinum'].n_sellers)}). The top 5% of sellers bring "
                f"{conc.pct_revenue_top5pct_sellers}% of GMV, the top 20% {conc.pct_revenue_top20pct_sellers}%.",
        "risk": f"{int(at_risk.n_sellers)} at-risk sellers ({at_risk.pct_of_revenue}% of revenue) run {at_risk.late_rate_pct}% late "
                f"vs {healthy.late_rate_pct}% for healthy ones. {int(insufficient.n_sellers):,} sellers "
                f"({insufficient.pct_of_sellers}%) have too few deliveries to judge.",
        "activation": f"{insufficient.pct_of_sellers}% of sellers have fewer than 5 deliveries, and not only newcomers: "
                      f"{pre2018.pct_below_5_deliveries}% of sellers who joined before 2018 didn't either. "
                      f"The {int(hundred.n_sellers)} sellers with 100+ deliveries bring {hundred.pct_of_revenue}% of revenue.",
        "state": f"RJ ({rj.pct_late}%) and BA ({ba.pct_late}%) run about {rj.pct_late / sp.pct_late:.1f}x São Paulo's "
                 f"late rate ({sp.pct_late}%).",
        "route": f"The same São Paulo sellers are {rmap.loc['SP -> SP'].pct_late}% late inside SP but "
                 f"{rmap.loc['SP -> RJ'].pct_late}% to RJ, while RJ → RJ is {rmap.loc['RJ -> RJ'].pct_late}%. "
                 f"Interstate: {rt.loc['interstate'].pct_late}% vs in-state {rt.loc['same state'].pct_late}%.",
        "review": f"Late orders average {late.avg_review_score} vs {on_time.avg_review_score} on time, and "
                  f"{late.pct_negative_review}% get a negative review vs {on_time.pct_negative_review}%. "
                  f"2-seller orders score {two_seller.avg_review_score} even though only {two_seller.pct_late}% are late.",
        "segment": f"Only {segments[segments.customer_segment.isin(REPEAT_SEGMENTS)].n_customers.sum():,} customers are repeat "
                   f"buyers. {int(lhv.n_customers):,} lapsed high-value one-timers spent R$ {lhv.total_spend / 1e6:.2f}M.",
        "freq": f"{one.pct_of_customers}% of customers ordered once. Only {second.pct_excl_same_day}% ordered again within "
                f"90 days (excluding same-day split checkouts).",
    }
    return {
        "kpis": kpis,
        "insights": insights,
        "tiers": records(tiers),
        "risk": records(risk),
        "activation": records(activation),
        "states": records(states),
        "routes": records(routes[routes.route.isin(ROUTES)].set_index("route").loc[ROUTES].reset_index()),
        "reviews": {"on_time": records(reviews[reviews.delivery == "on time"])[0], "late": records(reviews[reviews.delivery == "late"])[0]},
        "segments": records(segments),
        "freq": {"once": float(one.pct_of_customers), "repeat": round(100 - float(one.pct_of_customers), 2)},
        "sellers": records(sellers),
        "n_sellers": int(len(sellers)),
        "generated": dt.date.today().isoformat(),
    }


PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Olist Seller Growth Strategy: Dashboard</title>
<script>__CHARTJS__</script>
<style>
:root { --bg:#f4f6f9; --card:#fff; --navy:#21295C; --deepblue:#065A82; --teal:#1C7293; --coral:#E8654A;
        --muted:#5B6B82; --text:#1A1A2E; --positive:#1a7f37; --gap:16px; --radius:10px; }
* { margin:0; padding:0; box-sizing:border-box; }
body { font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--text); line-height:1.5; }
.wrap { max-width:1400px; margin:0 auto; padding:var(--gap); }
header { background:var(--navy); color:#fff; padding:24px 28px; border-radius:var(--radius); margin-bottom:var(--gap); }
header h1 { font-size:22px; margin-bottom:4px; }
header .sub { font-size:13px; color:#B9CBE6; }
.kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:var(--gap); margin-bottom:var(--gap); }
.kpi { background:var(--card); border-radius:var(--radius); padding:18px 20px; box-shadow:0 1px 3px rgba(0,0,0,.08); }
.kpi .label { font-size:12px; color:var(--muted); text-transform:uppercase; letter-spacing:.04em; margin-bottom:6px; }
.kpi .value { font-size:26px; font-weight:700; color:var(--navy); }
.kpi .value.accent { color:var(--coral); }
h2 { font-size:16px; color:var(--navy); margin:28px 0 12px 4px; }
.row { display:grid; grid-template-columns:repeat(auto-fit,minmax(420px,1fr)); gap:var(--gap); margin-bottom:var(--gap); }
.card { background:var(--card); border-radius:var(--radius); padding:18px 22px; box-shadow:0 1px 3px rgba(0,0,0,.08); }
.card h3 { font-size:13px; font-weight:600; margin-bottom:12px; }
.chart { position:relative; height:260px; }
.insight { font-size:12.5px; color:var(--muted); margin-top:10px; }
.table-card { overflow-x:auto; }
.table-head { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px; }
.filters { display:flex; gap:8px; align-items:center; font-size:13px; }
select { padding:5px 8px; border:1px solid #d0d7de; border-radius:6px; font-size:13px; background:#fff; }
table { width:100%; border-collapse:collapse; font-size:12.5px; }
th { text-align:left; padding:8px 10px; border-bottom:2px solid #dee2e6; color:var(--muted); font-size:11px; text-transform:uppercase; letter-spacing:.03em; white-space:nowrap; cursor:pointer; user-select:none; }
th:hover { color:var(--navy); background:#f8f9fa; }
td { padding:8px 10px; border-bottom:1px solid #f0f0f0; }
tbody tr:hover { background:#f8f9fa; }
.badge { display:inline-block; padding:2px 8px; border-radius:10px; font-size:11px; font-weight:600; }
.at_risk { background:#FDEDEA; color:#B4432D; } .healthy { background:#EAF3EE; color:var(--positive); }
.insufficient_history { background:#ECEFF1; color:#546E7A; }
.tier-platinum { background:#EDE7F6; color:#5E35B1; } .tier-gold { background:#FFF8E1; color:#8A6400; }
.tier-silver { background:#ECEFF1; color:#546E7A; } .tier-bronze { background:#EFEBE9; color:#795548; }
.pager { display:flex; justify-content:space-between; align-items:center; margin-top:12px; font-size:12.5px; color:var(--muted); }
.pager button { padding:5px 12px; border:1px solid #d0d7de; border-radius:6px; background:#fff; cursor:pointer; }
.pager button:disabled { opacity:.4; cursor:default; }
footer { text-align:center; font-size:12px; color:var(--muted); padding:20px 0; }
footer a { color:var(--deepblue); }
@media (max-width:768px) { .row { grid-template-columns:1fr; } }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>Olist Seller Growth Strategy: Dashboard</h1>
    <div class="sub">Snapshot of olist-data-platform's marts &middot; orders 2016&ndash;2018 &middot; generated <span id="generated"></span> &middot; companion to the findings deck</div>
  </header>

  <section class="kpis">
    <div class="kpi"><div class="label">Total GMV</div><div class="value" id="k-gmv"></div></div>
    <div class="kpi"><div class="label">Orders</div><div class="value" id="k-orders"></div></div>
    <div class="kpi"><div class="label">Late delivery rate</div><div class="value accent" id="k-late"></div></div>
    <div class="kpi"><div class="label">Review gap, on time vs late</div><div class="value accent" id="k-gap"></div></div>
    <div class="kpi"><div class="label">Revenue from top 5% of sellers</div><div class="value" id="k-top5"></div></div>
    <div class="kpi"><div class="label">Sellers with &lt; 5 deliveries</div><div class="value accent" id="k-insuff"></div></div>
  </section>

  <h2>Sellers</h2>
  <section class="row">
    <div class="card"><h3>% of revenue by seller tier</h3><div class="chart"><canvas id="c-tier" role="img" aria-label="Bar chart of revenue share by seller tier"></canvas></div><p class="insight" id="i-tier"></p></div>
    <div class="card"><h3>Sellers by delivered-order history: % of sellers vs % of revenue</h3><div class="chart"><canvas id="c-activation" role="img" aria-label="Bar chart of sellers and revenue by delivered-order band"></canvas></div><p class="insight" id="i-activation"></p></div>
  </section>
  <section class="row">
    <div class="card"><h3>Seller risk status (% of sellers)</h3><div class="chart"><canvas id="c-risk" role="img" aria-label="Doughnut chart of seller risk status"></canvas></div><p class="insight" id="i-risk"></p></div>
    <div class="card"><h3>Customers by segment (dark = repeat buyers)</h3><div class="chart"><canvas id="c-segment" role="img" aria-label="Bar chart of customers by segment"></canvas></div><p class="insight" id="i-segment"></p></div>
  </section>

  <h2>Delivery &amp; reviews</h2>
  <section class="row">
    <div class="card"><h3>Late rate by route (seller state &rarr; customer state)</h3><div class="chart"><canvas id="c-route" role="img" aria-label="Bar chart of late delivery rate by route"></canvas></div><p class="insight" id="i-route"></p></div>
    <div class="card"><h3>Late rate by customer state (top 10 by orders)</h3><div class="chart"><canvas id="c-state" role="img" aria-label="Bar chart of late delivery rate by customer state"></canvas></div><p class="insight" id="i-state"></p></div>
  </section>
  <section class="row">
    <div class="card"><h3>% negative reviews (score &le; 2): on time vs late</h3><div class="chart"><canvas id="c-review" role="img" aria-label="Bar chart of negative review share, on time vs late"></canvas></div><p class="insight" id="i-review"></p></div>
    <div class="card"><h3>Customers: one-time vs repeat</h3><div class="chart"><canvas id="c-freq" role="img" aria-label="Doughnut chart of one-time vs repeat customers"></canvas></div><p class="insight" id="i-freq"></p></div>
  </section>

  <h2>Seller detail</h2>
  <section class="card table-card">
    <div class="table-head">
      <h3 id="table-title"></h3>
      <div class="filters">
        <label for="f-tier">Tier</label>
        <select id="f-tier"><option value="all">All</option><option>platinum</option><option>gold</option><option>silver</option><option>bronze</option></select>
        <label for="f-status">Status</label>
        <select id="f-status"><option value="all">All</option><option value="at_risk">At risk</option><option value="healthy">Healthy</option><option value="insufficient_history">Insufficient history</option></select>
      </div>
    </div>
    <table>
      <thead><tr>
        <th data-col="seller">Seller</th><th data-col="seller_state">State</th><th data-col="revenue_tier">Tier</th>
        <th data-col="delivered_orders">Delivered</th><th data-col="gross_revenue">Revenue</th>
        <th data-col="late_delivery_pct">Late %</th><th data-col="avg_review_score">Avg review</th><th data-col="risk_status">Status</th>
      </tr></thead>
      <tbody id="rows"></tbody>
    </table>
    <div class="pager"><span id="page-info"></span><div><button id="prev">Previous</button> <button id="next">Next</button></div></div>
  </section>

  <footer>
    Data: Olist Brazilian E-Commerce dataset (2016&ndash;2018). Numbers come from
    <a href="https://github.com/guiarpi/olist-business-case/blob/main/results/README.md">results/README.md</a>.
    Portfolio: <a href="https://github.com/guiarpi/olist-data-platform">olist-data-platform</a> &middot;
    <a href="https://github.com/guiarpi/olist-data-governance">olist-data-governance</a> &middot;
    <a href="https://github.com/guiarpi/olist-business-case">olist-business-case</a> &middot;
    <a href="https://github.com/guiarpi/olist-product-analytics">olist-product-analytics</a>
  </footer>
</div>
<script>
const DATA = __DATA__;
const P = { navy:"#21295C", blue:"#065A82", teal:"#1C7293", coral:"#E8654A", grey:"#B7C2D0", light:"#A9C6DE" };
const money = v => v >= 1e6 ? "R$ " + (v/1e6).toFixed(2) + "M" : v >= 1e3 ? "R$ " + (v/1e3).toFixed(1) + "K" : "R$ " + v.toFixed(0);
const pct = v => v.toFixed(2) + "%";
const cap = s => s.replace(/_/g, " ");
Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
Chart.defaults.color = "#5B6B82";
Chart.defaults.maintainAspectRatio = false;
const pctAxis = { beginAtZero:true, ticks:{ callback:v => v + "%" }, grid:{ color:"#eef0f3" } };
const noGrid = { grid:{ display:false } };

document.getElementById("generated").textContent = DATA.generated;
document.getElementById("k-gmv").textContent = money(DATA.kpis.gmv);
document.getElementById("k-orders").textContent = DATA.kpis.orders.toLocaleString("en");
document.getElementById("k-late").textContent = pct(DATA.kpis.late);
document.getElementById("k-gap").textContent = DATA.kpis.review_gap.toFixed(2) + " pts";
document.getElementById("k-top5").textContent = pct(DATA.kpis.top5);
document.getElementById("k-insuff").textContent = pct(DATA.kpis.insufficient_pct);
for (const [k, v] of Object.entries(DATA.insights)) document.getElementById("i-" + k).textContent = v;

const tierOrder = ["platinum", "gold", "silver", "bronze"];
const tiers = tierOrder.map(t => DATA.tiers.find(r => r.revenue_tier === t));
new Chart(document.getElementById("c-tier"), { type:"bar",
  data:{ labels:tiers.map(r => [r.revenue_tier[0].toUpperCase() + r.revenue_tier.slice(1), r.n_sellers.toLocaleString("en") + " sellers"]),
         datasets:[{ data:tiers.map(r => r.pct_of_revenue), backgroundColor:P.blue, borderRadius:4 }] },
  options:{ plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label:c => pct(c.parsed.y) + " of revenue" } } }, scales:{ x:noGrid, y:pctAxis } } });

new Chart(document.getElementById("c-activation"), { type:"bar",
  data:{ labels:DATA.activation.map(r => r.delivered_orders_band),
         datasets:[{ label:"% of sellers", data:DATA.activation.map(r => r.pct_of_sellers), backgroundColor:P.coral, borderRadius:4 },
                   { label:"% of revenue", data:DATA.activation.map(r => r.pct_of_revenue), backgroundColor:P.navy, borderRadius:4 }] },
  options:{ plugins:{ legend:{ position:"bottom" } }, scales:{ x:{ ...noGrid, title:{ display:true, text:"Delivered orders per seller" } }, y:pctAxis } } });

const riskOrder = ["healthy", "insufficient_history", "at_risk"];
const risk = riskOrder.map(s => DATA.risk.find(r => r.risk_status === s));
new Chart(document.getElementById("c-risk"), { type:"doughnut",
  data:{ labels:risk.map(r => cap(r.risk_status)), datasets:[{ data:risk.map(r => r.pct_of_sellers), backgroundColor:[P.blue, P.grey, P.coral], borderColor:"#fff", borderWidth:2 }] },
  options:{ cutout:"58%", plugins:{ legend:{ position:"bottom", labels:{ usePointStyle:true } },
    tooltip:{ callbacks:{ label:c => { const r = risk[c.dataIndex]; return `${cap(r.risk_status)}: ${pct(r.pct_of_sellers)} of sellers, ${pct(r.pct_of_revenue)} of revenue`; } } } } } });

const segs = [...DATA.segments].sort((a, b) => b.n_customers - a.n_customers);
new Chart(document.getElementById("c-segment"), { type:"bar",
  data:{ labels:segs.map(r => cap(r.customer_segment)),
         datasets:[{ data:segs.map(r => r.n_customers), backgroundColor:segs.map(r => ["champions","loyal","at_risk"].includes(r.customer_segment) ? P.navy : P.light), borderRadius:4 }] },
  options:{ indexAxis:"y", plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label:c => { const r = segs[c.dataIndex]; return `${r.n_customers.toLocaleString("en")} customers, avg spend R$ ${r.avg_spend.toFixed(0)}`; } } } },
    scales:{ x:{ beginAtZero:true, grid:{ color:"#eef0f3" } }, y:noGrid } } });

new Chart(document.getElementById("c-route"), { type:"bar",
  data:{ labels:DATA.routes.map(r => r.route.replace(" -> ", " → ")),
         datasets:[{ data:DATA.routes.map(r => r.pct_late), backgroundColor:DATA.routes.map(r => r.pct_late >= 10 ? P.coral : P.teal), borderRadius:4 }] },
  options:{ plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label:c => `${pct(c.parsed.y)} late (${DATA.routes[c.dataIndex].delivered_orders.toLocaleString("en")} delivered orders)` } } },
    scales:{ x:noGrid, y:pctAxis } } });

const states = [...DATA.states].sort((a, b) => a.pct_late - b.pct_late);
new Chart(document.getElementById("c-state"), { type:"bar",
  data:{ labels:states.map(r => r.customer_state), datasets:[{ data:states.map(r => r.pct_late), backgroundColor:states.map(r => r.pct_late >= 10 ? P.coral : P.teal), borderRadius:4 }] },
  options:{ plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label:c => pct(c.parsed.y) + " late" } } }, scales:{ x:noGrid, y:pctAxis } } });

const rv = DATA.reviews;
new Chart(document.getElementById("c-review"), { type:"bar",
  data:{ labels:[["On time", "avg review " + rv.on_time.avg_review_score.toFixed(2)], ["Late", "avg review " + rv.late.avg_review_score.toFixed(2)]],
         datasets:[{ data:[rv.on_time.pct_negative_review, rv.late.pct_negative_review], backgroundColor:[P.blue, P.coral], borderRadius:4 }] },
  options:{ plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label:c => pct(c.parsed.y) + " negative" } } }, scales:{ x:noGrid, y:pctAxis } } });

new Chart(document.getElementById("c-freq"), { type:"doughnut",
  data:{ labels:["Ordered once", "Ordered 2+ times"], datasets:[{ data:[DATA.freq.once, DATA.freq.repeat], backgroundColor:[P.light, P.navy], borderColor:"#fff", borderWidth:2 }] },
  options:{ cutout:"58%", plugins:{ legend:{ position:"bottom", labels:{ usePointStyle:true } }, tooltip:{ callbacks:{ label:c => c.label + ": " + pct(c.parsed) } } } } });

// Seller table: sortable, filterable; NULL values render as "–" and sort last.
const table = { rows:DATA.sellers, col:"gross_revenue", dir:-1, page:0, size:50 };
document.getElementById("table-title").textContent = `All sellers (${DATA.n_sellers.toLocaleString("en")}): click a header to sort`;
function render() {
  const tier = document.getElementById("f-tier").value, status = document.getElementById("f-status").value;
  const rows = table.rows.filter(r => (tier === "all" || r.revenue_tier === tier) && (status === "all" || r.risk_status === status))
    .sort((a, b) => { const x = a[table.col], y = b[table.col];
      if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
      return (x < y ? -1 : x > y ? 1 : 0) * table.dir; });
  const pages = Math.max(1, Math.ceil(rows.length / table.size));
  table.page = Math.min(table.page, pages - 1);
  const start = table.page * table.size;
  document.getElementById("rows").innerHTML = rows.slice(start, start + table.size).map(r => `<tr>
    <td>${r.seller}</td><td>${r.seller_state ?? "–"}</td>
    <td><span class="badge tier-${r.revenue_tier}">${r.revenue_tier}</span></td>
    <td>${r.delivered_orders.toLocaleString("en")}</td><td>${money(r.gross_revenue)}</td>
    <td>${r.late_delivery_pct == null ? "–" : r.late_delivery_pct.toFixed(1) + "%"}</td>
    <td>${r.avg_review_score == null ? "–" : r.avg_review_score.toFixed(2)}</td>
    <td><span class="badge ${r.risk_status}">${cap(r.risk_status)}</span></td></tr>`).join("");
  document.getElementById("page-info").textContent = rows.length ? `Showing ${start + 1}-${Math.min(start + table.size, rows.length)} of ${rows.length.toLocaleString("en")}` : "No sellers match";
  document.getElementById("prev").disabled = table.page === 0;
  document.getElementById("next").disabled = table.page >= pages - 1;
}
document.querySelectorAll("th[data-col]").forEach(th => th.addEventListener("click", () => {
  const c = th.dataset.col; table.dir = table.col === c ? -table.dir : -1; table.col = c; render(); }));
["f-tier", "f-status"].forEach(id => document.getElementById(id).addEventListener("change", () => { table.page = 0; render(); }));
document.getElementById("prev").addEventListener("click", () => { table.page--; render(); });
document.getElementById("next").addEventListener("click", () => { table.page++; render(); });
render();
</script>
</body>
</html>
"""


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--db", default=os.environ.get("OLIST_DB_PATH", str(DEFAULT_DB)))
    args = parser.parse_args()
    data = build_data(args.db)
    payload = json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
    payload = payload.replace("</", "<\\/")  # keep the inline <script> block intact
    html = PAGE.replace("__CHARTJS__", CHARTJS).replace("__DATA__", payload)
    out = ROOT / "deck" / "dashboard.html"
    out.write_text(html)
    # Summary (everything but the per-seller table) for the deck builder
    summary = {k: v for k, v in data.items() if k != "sellers"}
    (RESULTS / "summary.json").write_text(json.dumps(summary, indent=1, ensure_ascii=False, allow_nan=False))
    print(f"Wrote {out.relative_to(ROOT)} ({len(html) / 1e3:.0f} KB, {data['n_sellers']:,} sellers)")


if __name__ == "__main__":
    main()
