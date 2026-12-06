// build_deck.js
// Builds deck/findings_deck.pptx from the query results in results/*.csv
// (written by scripts/run_analysis.py), so every number on a slide traces to a
// query in sql/. Charts are native PowerPoint charts; speaker notes carry the
// talk track and caveats.
//
//   npm install && npm run deck

const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");
const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));

const { ROOT, csv, by, n, p2 } = require("./results");

const OUT = path.join(ROOT, "deck", "findings_deck.pptx");
const REPO = "github.com/guiarpi/olist-business-case";

// ---------- data ----------

const overview = csv("01_overview_1")[0];
const tiers = by(csv("02_seller_profitability_1"), "revenue_tier");
const conc = csv("02_seller_profitability_2")[0];
const risk = by(csv("02_seller_profitability_3"), "risk_status");
const states = by(csv("03_late_delivery_drivers_1"), "customer_state");
const routeType = by(csv("03_late_delivery_drivers_2"), "route_type");
const routes = by(csv("03_late_delivery_drivers_3"), "route");
const sellerCount = by(csv("03_late_delivery_drivers_4"), "seller_count");
const reviews = by(csv("04_review_score_drivers_1"), "delivery");
const lateBuckets = by(csv("04_review_score_drivers_2"), "seller_late_bucket");
const segments = csv("05_customer_segments_1");
const seg = by(segments, "customer_segment");
const freq = by(csv("05_customer_segments_2"), "frequency");
const second = csv("05_customer_segments_3")[0];
const firstReview = by(csv("05_customer_segments_4"), "first_order_review");
const activation = csv("06_seller_activation_1");
const act = by(activation, "delivered_orders_band");
const pre2018 = csv("06_seller_activation_3")[0];

const reviewGap = (reviews["on time"].avg_review_score - reviews.late.avg_review_score).toFixed(2);
const repeatBuyers = segments.filter((s) => ["champions", "loyal", "at_risk"].includes(s.customer_segment)).reduce((a, s) => a + s.n_customers, 0);

// ---------- theme ----------
const THEME = {
  name: "Olist Growth",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1A1A2E", lt1: "FFFFFF", dk2: "21295C", lt2: "F4F6F9",
    accent1: "065A82", accent2: "E8654A", accent3: "1C7293", accent4: "A9C6DE",
    accent5: "B7C2D0", accent6: "5B6B82", hlink: "065A82", folHlink: "5B6B82",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 in
pres.title = "Olist Seller Growth Strategy";
pres.subject = "Findings deck: seller revenue, delivery reliability, reviews and customers";
pres.author = "guiarpi";
pres.company = "olist-business-case";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.2, w: 11.7, h: 1.4, fontSize: 44, bold: true, color: C.background1, valign: "bottom", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 3.8, w: 10.5, h: 1.2, fontSize: 20, color: C.accent4, valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  margin: [0.5, 0.6, 0.7, 0.6],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 1.0, fontSize: 32, bold: true, color: C.text2, valign: "top", margin: 0 }, text: "" } },
    { text: { text: `Olist seller growth strategy  ·  ${REPO}`, options: { x: 0.6, y: 7.0, w: 9, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: C.accent6, align: "right" },
});

// ---------- helpers ----------
const body = (slide, text, opts) => slide.addText(text, { isTextBox: true, fontSize: 15, color: C.text1, valign: "top", margin: 0, ...opts });
const chartBase = () => ({
  catAxisLabelColor: HEX.accent6, valAxisLabelColor: HEX.accent6, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
  catAxisLabelFontSize: 12, valAxisLabelFontSize: 11, dataLabelFontSize: 12, dataLabelFontFace: "+mn-lt", dataLabelColor: HEX.dk1,
  valGridLine: { color: "E3E7ED", size: 0.75 }, catGridLine: { style: "none" }, valAxisLineShow: false,
  showValue: true, dataLabelPosition: "outEnd", showLegend: false, legendFontFace: "+mn-lt", legendFontSize: 12,
  titleFontFace: "+mn-lt", titleFontSize: 14, titleColor: HEX.dk2,
});
function bullets(slide, items, opts) {
  slide.addText(
    items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1, paraSpaceAfter: 10 } })),
    { isTextBox: true, fontSize: 15, color: C.text1, valign: "top", margin: 0, ...opts },
  );
}
function stat(slide, x, y, w, value, label, color, name, size = 48) {
  slide.addText(value, { isTextBox: true, x, y, w, h: 0.95, fontSize: size, bold: true, color, fontFace: THEME.headFontFace, margin: 0, objectName: `${name} value` });
  slide.addText(label, { isTextBox: true, x, y: y + 1.0, w, h: 0.8, fontSize: 14, color: C.accent6, margin: 0, valign: "top", objectName: `${name} label` });
}
function card(slide, x, y, w, h, name) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: C.background2 }, line: { color: C.background2 }, objectName: name });
}
function badge(slide, x, y, label, color, name) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: 0.55, h: 0.55, fill: { color }, line: { color }, objectName: `${name} badge` });
  slide.addText(label, { isTextBox: true, x, y, w: 0.55, h: 0.55, fontSize: 16, bold: true, color: C.background1, align: "center", valign: "middle", margin: 0, objectName: `${name} badge text` });
}

// ---------- 1. title ----------
pres.addSection({ title: "Introduction" });
let s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Introduction" });
s.addText("Olist Seller Growth Strategy", { placeholder: "title" });
s.addText("What drives revenue, late deliveries and bad reviews on a Brazilian marketplace, and what to do about it", { placeholder: "body" });
s.addText(`Olist public dataset  ·  ${n(overview.total_orders)} orders, 2016–2018  ·  ${REPO}`, { isTextBox: true, x: 0.8, y: 6.4, w: 11, h: 0.4, fontSize: 13, color: C.accent5, margin: 0 });
s.addNotes("Case: a data analyst advising Olist, a Brazilian marketplace connecting small sellers to customers, on seller growth strategy. All numbers come from documented SQL over the olist-data-platform marts; results/README.md has every table.");

// ---------- 2. answer up front ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Introduction" });
s.addText("The answer up front", { placeholder: "title" });
const qa = [
  ["Which sellers drive revenue?", `Very few: the top 5% bring ${p2(conc.pct_revenue_top5pct_sellers)} of GMV, while ${p2(risk.insufficient_history.pct_of_sellers)} of sellers have fewer than 5 deliveries.`],
  ["What drives late deliveries?", `The route, not the seller: São Paulo sellers are ${p2(routes["SP -> SP"].pct_late)} late inside SP but ${p2(routes["SP -> RJ"].pct_late)} late to Rio.`],
  ["What drives bad reviews?", `Lateness: ${p2(reviews.late.pct_negative_review)} of late orders get a negative review vs ${p2(reviews["on time"].pct_negative_review)} on time.`],
  ["What should Olist do?", "Fix the interstate lanes, get new sellers to their first 5 deliveries, and protect the top sellers."],
];
qa.forEach(([q, a], i) => {
  const y = 1.6 + i * 1.3;
  badge(s, 0.6, y + 0.05, String(i + 1), i === 3 ? C.accent2 : C.text2, `Q${i + 1}`);
  s.addText(q, { isTextBox: true, x: 1.45, y, w: 11.2, h: 0.4, fontSize: 18, bold: true, color: C.text2, margin: 0, objectName: `Q${i + 1} question` });
  body(s, a, { x: 1.45, y: y + 0.45, w: 11.2, h: 0.7, objectName: `Q${i + 1} answer` });
});
s.addNotes("Pyramid structure: the four questions from the brief, each answered in one line. The rest of the deck is the evidence, in the same order.");

// ---------- 3. at a glance ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Introduction" });
s.addText("The business at a glance", { placeholder: "title" });
const glance = [
  [`R$${(overview.total_gmv / 1e6).toFixed(1)}M`, `R$ ${(overview.total_gmv / 1e6).toFixed(2)}M GMV across ${n(overview.total_orders)} orders, 2016–2018`, C.text2],
  [p2(overview.pct_late_of_delivered), "of delivered orders arrived after the estimated date", C.accent2],
  [p2(risk.insufficient_history.pct_of_sellers), "of sellers have fewer than 5 delivered orders", C.accent2],
  [`${Number(freq[1].pct_of_customers).toFixed(1)}%`, "of customers ordered exactly once", C.text2],
];
glance.forEach(([v, l, col], i) => {
  card(s, 0.6 + i * 3.08, 1.9, 2.85, 2.6, `Stat card ${i + 1}`);
  stat(s, 0.85 + i * 3.08, 2.25, 2.4, v, l, col, `Stat ${i + 1}`, 40);
});
body(s, "Revenue is concentrated in a few sellers, most sellers never build a track record, and late delivery, driven by where orders travel, is the biggest lever on customer satisfaction.", { x: 0.6, y: 5.0, w: 12.1, h: 1.2, fontSize: 18, italic: true, color: C.text2 });
s.addNotes("Definitions: GMV = items + freight, all order statuses. Late = delivered on a day after the estimated date (same-day counts as on time). Customers = unique people (customer_unique_id), not Olist's per-order customer_id.");

// ---------- 4. concentration ----------
pres.addSection({ title: "Sellers" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Sellers" });
s.addText("Revenue rests on a small group of sellers", { placeholder: "title" });
const tierOrder = ["platinum", "gold", "silver", "bronze"];
s.addChart(pres.charts.BAR, [{ name: "% of revenue", labels: tierOrder.map((t) => `${t[0].toUpperCase() + t.slice(1)} (${n(tiers[t].n_sellers)})`), values: tierOrder.map((t) => tiers[t].pct_of_revenue) }], {
  x: 0.6, y: 1.5, w: 7.2, h: 5.2, barDir: "col", chartColors: [HEX.accent1], showTitle: true, title: "% of revenue by seller tier (number of sellers)",
  dataLabelFormatCode: '0.0"%"', valAxisLabelFormatCode: '0"%"', valAxisMaxVal: 45, ...chartBase(), objectName: "Revenue by tier chart",
});
bullets(s, [
  `Top 5% of sellers: ${p2(conc.pct_revenue_top5pct_sellers)} of revenue. Top 20%: ${p2(conc.pct_revenue_top20pct_sellers)}.`,
  `Gold (${n(tiers.gold.n_sellers)} sellers) brings more than platinum (${n(tiers.platinum.n_sellers)}): ${p2(tiers.gold.pct_of_revenue)} vs ${p2(tiers.platinum.pct_of_revenue)}.`,
  `Bronze is ${p2(tiers.bronze.pct_of_sellers)} of sellers but ${p2(tiers.bronze.pct_of_revenue)} of revenue.`,
  `Late rates are similar across tiers (${p2(tiers.bronze.late_rate_pct)}–${p2(tiers.platinum.late_rate_pct)}): lateness isn't a small-seller problem.`,
], { x: 8.2, y: 1.7, w: 4.5, h: 5.0 });
s.addNotes("Tiers by gross revenue: platinum >= R$50k, gold >= R$10k, silver >= R$1k. The concentration means losing a handful of top sellers outweighs any other risk in this analysis. Late rates are order-weighted.");

// ---------- 5. activation (headline) ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Sellers" });
s.addText(`${Math.round(risk.insufficient_history.pct_of_sellers)}% of sellers never build a track record`, { placeholder: "title" });
const bands = activation.map((r) => r.delivered_orders_band);
s.addChart(pres.charts.BAR, [
  { name: "% of sellers", labels: bands, values: activation.map((r) => r.pct_of_sellers) },
  { name: "% of revenue", labels: bands, values: activation.map((r) => r.pct_of_revenue) },
], {
  x: 0.6, y: 1.5, w: 7.6, h: 5.2, barDir: "col", barGrouping: "clustered", chartColors: [HEX.accent2, HEX.dk2],
  showTitle: true, title: "Sellers by delivered orders: share of sellers vs share of revenue", dataLabelFormatCode: '0"%"', valAxisLabelFormatCode: '0"%"',
  ...chartBase(), showLegend: true, legendPos: "b", dataLabelFontSize: 10, showCatAxisTitle: true, catAxisTitle: "Delivered orders per seller",
  catAxisTitleColor: HEX.accent6, catAxisTitleFontSize: 12, objectName: "Seller activation chart",
});
bullets(s, [
  `${n(risk.insufficient_history.n_sellers)} sellers have fewer than 5 deliveries; ${n(act["1"].n_sellers)} sold exactly once.`,
  `Not just newcomers: ${pre2018.pct_below_5_deliveries}% of sellers who joined before 2018 never reached 5 either.`,
  `Meanwhile ${n(act["100+"].n_sellers)} sellers with 100+ deliveries bring ${p2(act["100+"].pct_of_revenue)} of revenue.`,
  "Activation, not seller quality, is the bigger seller-side problem.",
], { x: 8.5, y: 1.7, w: 4.2, h: 5.0 });
s.addNotes(`Caveat handled: sellers who joined in 2018 had little time to reach 5 deliveries, so the clean comparison is sellers who joined before 2018 (${n(pre2018.sellers_joined_before_2018)} sellers, at least 8 months of trading): ${pre2018.pct_below_5_deliveries}% still stayed below 5. See sql/06_seller_activation.sql.`);

// ---------- 6. risk ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Sellers" });
s.addText("Problem sellers are few once you require evidence", { placeholder: "title" });
const riskCards = [
  ["healthy", "Healthy", C.accent1],
  ["insufficient_history", "Too little history (< 5 deliveries)", C.accent6],
  ["at_risk", "At risk", C.accent2],
];
riskCards.forEach(([k, label, col], i) => {
  const x = 0.6 + i * 4.1;
  const r = risk[k];
  card(s, x, 1.6, 3.85, 3.6, `${label} card`);
  s.addText(label, { isTextBox: true, x: x + 0.3, y: 1.8, w: 3.3, h: 0.5, fontSize: 16, bold: true, color: col, margin: 0, objectName: `${label} heading` });
  s.addText(n(r.n_sellers), { isTextBox: true, x: x + 0.3, y: 2.35, w: 3.3, h: 0.9, fontSize: 48, bold: true, color: col, fontFace: THEME.headFontFace, margin: 0, objectName: `${label} count` });
  s.addText([
    { text: `${p2(r.pct_of_sellers)} of sellers`, options: { breakLine: true } },
    { text: `${p2(r.pct_of_revenue)} of revenue`, options: { breakLine: true } },
    { text: `${p2(r.late_rate_pct)} late, avg review ${Number(r.avg_review_weighted).toFixed(2)}` },
  ], { isTextBox: true, x: x + 0.3, y: 3.35, w: 3.4, h: 1.6, fontSize: 14, color: C.text1, margin: 0, paraSpaceAfter: 6, objectName: `${label} detail` });
});
body(s, `At-risk = at least 5 deliveries and an average review below 3.0 or more than 20% late. A first version counted 250 sellers as "50%+ late"; half had never delivered anything, and only ${lateBuckets["50%+"].n_sellers_5plus_deliveries} sellers are 50%+ late with 5 or more deliveries.`, { x: 0.6, y: 5.5, w: 12.1, h: 1.2, fontSize: 14, color: C.accent6 });
s.addNotes("Why the minimum history: with 1-3 deliveries one late parcel produces a 33-100% late rate. Rates on this slide are order-weighted. The at-risk group is a real quality problem (23.55% late) but a small one: enforcement carries little revenue risk.");

// ---------- 7. routes ----------
pres.addSection({ title: "Delivery and reviews" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Delivery and reviews" });
s.addText("Lateness follows the route, not the seller", { placeholder: "title" });
const lanes = ["SP -> SP", "SP -> PR", "SP -> MG", "SP -> RS", "SP -> SC", "SP -> ES", "SP -> BA", "SP -> RJ", "RJ -> RJ"];
s.addChart(pres.charts.BAR, [{ name: "% late", labels: lanes.map((l) => l.replace(" -> ", "→")), values: lanes.map((l) => routes[l].pct_late) }], {
  x: 0.6, y: 1.5, w: 7.8, h: 5.2, barDir: "col", showTitle: true, title: "Late rate by route, seller state → customer state (delivered orders)",
  chartColors: lanes.map((l) => (routes[l].pct_late >= 10 ? HEX.accent2 : HEX.accent3)), dataLabelFormatCode: '0.0"%"', valAxisLabelFormatCode: '0"%"', ...chartBase(), objectName: "Late rate by route chart",
});
bullets(s, [
  `The same São Paulo sellers: ${p2(routes["SP -> SP"].pct_late)} late inside SP, ${p2(routes["SP -> RJ"].pct_late)} to Rio, ${p2(routes["SP -> BA"].pct_late)} to Bahia.`,
  `Rio sellers delivering in Rio: ${p2(routes["RJ -> RJ"].pct_late)}.`,
  `Interstate ${p2(routeType.interstate.pct_late)} vs in-state ${p2(routeType["same state"].pct_late)}.`,
  `So RJ and BA customers see ~${(states.RJ.pct_late / states.SP.pct_late).toFixed(1)}x São Paulo's late rate: it's carriers and lanes, not sellers.`,
], { x: 8.8, y: 1.7, w: 3.9, h: 5.0 });
s.addNotes("Route = seller's state to customer's state, single-seller delivered orders. Seller location per order comes from the platform's staging views because the order mart has no seller. Descriptive, not causal: estimates on long lanes may also be set too tight, which is itself part of the fix.");

// ---------- 8. reviews ----------
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Delivery and reviews" });
s.addText("Late delivery is the biggest lever on reviews", { placeholder: "title" });
s.addChart(pres.charts.BAR, [{ name: "% negative reviews", labels: ["On time", "Late"], values: [reviews["on time"].pct_negative_review, reviews.late.pct_negative_review] }], {
  x: 0.6, y: 1.5, w: 5.6, h: 5.2, barDir: "col", showTitle: true, title: "% of orders with a negative review (score 1–2)", chartColors: [HEX.accent1, HEX.accent2],
  dataLabelFormatCode: '0.0"%"', valAxisLabelFormatCode: '0"%"', valAxisMaxVal: 70, ...chartBase(), objectName: "Negative reviews chart",
});
stat(s, 6.8, 1.7, 2.7, reviews["on time"].avg_review_score.toFixed(2), "avg review, on time", C.accent1, "On-time review");
stat(s, 9.8, 1.7, 2.7, reviews.late.avg_review_score.toFixed(2), "avg review, late", C.accent2, "Late review");
bullets(s, [
  `A ${reviewGap}-point gap; negative reviews are ${(reviews.late.pct_negative_review / reviews["on time"].pct_negative_review).toFixed(1)}x as common when late.`,
  `Orders split across 2 sellers score ${sellerCount[2].avg_review_score.toFixed(2)} even though only ${p2(sellerCount[2].pct_late)} are late: a split-order experience problem worth researching.`,
], { x: 6.8, y: 3.8, w: 5.9, h: 2.9 });
s.addNotes(`Descriptive comparison over ${n(reviews["on time"].n_orders + reviews.late.n_orders)} reviewed delivered orders; no controls. Some reviews are written before a late parcel arrives. Multi-seller orders have one delivery date in the source, so a late second parcel can be invisible.`);

// ---------- 9. customers ----------
pres.addSection({ title: "Customers" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Customers" });
s.addText(`${Number(freq[1].pct_of_customers).toFixed(0)}% of customers buy once, good experience or not`, { placeholder: "title" });
const segOrder = [...segments].sort((a, b) => a.n_customers - b.n_customers);
s.addChart(pres.charts.BAR, [{ name: "Customers", labels: segOrder.map((r) => r.customer_segment.replace(/_/g, " ")), values: segOrder.map((r) => r.n_customers) }], {
  x: 0.6, y: 1.5, w: 7.0, h: 5.2, barDir: "bar", showTitle: true, title: "Customers by segment (dark = repeat buyers)",
  chartColors: segOrder.map((r) => (["champions", "loyal", "at_risk"].includes(r.customer_segment) ? HEX.dk2 : HEX.accent4)),
  dataLabelFormatCode: "#,##0", valAxisLabelFormatCode: "#,##0", ...chartBase(), objectName: "Customer segments chart",
});
bullets(s, [
  `Only ${n(repeatBuyers)} of ${n(segments.reduce((a, r) => a + r.n_customers, 0))} customers are repeat buyers.`,
  `${p2(second.pct_excl_same_day)} order again within 90 days (excluding same-day split checkouts).`,
  `A negative first review barely matters: ${p2(firstReview["negative (1-2)"].pct_placed_second_order)} return vs ${p2(firstReview["positive (4-5)"].pct_placed_second_order)} after a positive one.`,
  `Targets: ${n(seg.recent_one_time.n_customers)} recent one-time buyers to convert, and ${n(seg.lapsed_high_value.n_customers)} lapsed high-value ones (R$ ${(seg.lapsed_high_value.total_spend / 1e6).toFixed(2)}M spent) to win back.`,
], { x: 8.0, y: 1.7, w: 4.7, h: 5.0 });
s.addNotes("Low repeat purchase looks structural to this marketplace, not a reaction to bad service, so better delivery alone won't create repeat buyers: it needs a deliberate second-order trigger, tested with an A/B test (see olist-product-analytics).");

// ---------- 10. recommendations ----------
pres.addSection({ title: "Recommendations" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Recommendations" });
s.addText("What to do first", { placeholder: "title" });
const recs = [
  ["Fix the interstate lanes", `Carrier SLAs and realistic estimates on SP→RJ, SP→BA, SP→ES (${p2(routes["SP -> RJ"].pct_late)}, ${p2(routes["SP -> BA"].pct_late)}, ${p2(routes["SP -> ES"].pct_late)} late).`],
  ["Activate new sellers", `Get each new seller to 5 deliveries: onboarding, listing review, first-sale visibility. ${n(risk.insufficient_history.n_sellers)} sellers are stuck below 5.`],
  ["Protect the top 5%", `Account management for the sellers who bring ${p2(conc.pct_revenue_top5pct_sellers)} of GMV.`],
  ["Remediate at-risk sellers", `SLA plan for ${n(risk.at_risk.n_sellers)} sellers (${p2(risk.at_risk.late_rate_pct)} late, ${p2(risk.at_risk.pct_of_revenue)} of revenue): low effort, low revenue risk.`],
];
recs.forEach(([h, t], i) => {
  const x = 0.6 + (i % 2) * 6.15, y = 1.55 + Math.floor(i / 2) * 2.25;
  card(s, x, y, 5.95, 2.0, `Recommendation ${i + 1} card`);
  badge(s, x + 0.3, y + 0.3, String(i + 1), C.accent2, `Recommendation ${i + 1}`);
  s.addText(h, { isTextBox: true, x: x + 1.1, y: y + 0.3, w: 4.6, h: 0.5, fontSize: 18, bold: true, color: C.text2, margin: 0, objectName: `Recommendation ${i + 1} heading` });
  body(s, t, { x: x + 1.1, y: y + 0.85, w: 4.6, h: 1.05, fontSize: 14, objectName: `Recommendation ${i + 1} detail` });
});
body(s, "Next: a tested second-order program for recent one-time buyers, a win-back test for lapsed high-value customers, and research into the split-order experience. Full ranking: docs/recommendation_matrix.md.", { x: 0.6, y: 6.15, w: 12.1, h: 0.7, fontSize: 14, color: C.accent6 });
s.addNotes("Ranked by effort vs impact in docs/recommendation_matrix.md. KPIs to track each one are in docs/kpi_framework.md, with baselines from this analysis.");

// ---------- 11. data quality / close ----------
s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Recommendations" });
s.addText("How these numbers were checked", { placeholder: "title" });
s.addText("Six data issues were found and fixed at the source before these results were final: an inflated revenue join, inverted and then arbitrary customer scoring, same-day deliveries counted late, sellers judged on 1–3 orders, and a query that counted sellers with no deliveries as \"50%+ late\". Each fix has a test that guards it.", { placeholder: "body" });
s.addText(`Analysis: ${REPO}  ·  Pipeline: github.com/guiarpi/olist-data-platform  ·  Governance: github.com/guiarpi/olist-data-governance`, { isTextBox: true, x: 0.8, y: 6.4, w: 11.7, h: 0.4, fontSize: 12, color: C.accent5, margin: 0 });
s.addNotes("Disclosed deliberately: catching these before a recommendation goes out is the job. The platform README lists each fix with the test that prevents a recurrence; the governance repo enforces the mart contracts in CI.");

// ---------- write + theme ----------
async function applyTheme(file) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const themePath = "ppt/theme/theme1.xml";
  let xml = await zip.file(themePath).async("string");
  for (const [slot, hex] of Object.entries(THEME.colors)) {
    const re = new RegExp(`<a:${slot}>.*?</a:${slot}>`);
    if (!re.test(xml)) throw new Error(`theme slot ${slot} not found`);
    xml = xml.replace(re, `<a:${slot}><a:srgbClr val="${hex}"/></a:${slot}>`);
  }
  xml = xml.replace(/<a:clrScheme name="[^"]*">/, `<a:clrScheme name="${THEME.name}">`).replace(/(<a:theme [^>]*name=")[^"]*(")/, `$1${THEME.name}$2`);
  zip.file(themePath, xml);
  // pptxgenjs writes crossesAt="autoZero", which PowerPoint repairs; the valid form is <c:crosses val="autoZero"/>
  for (const f of Object.keys(zip.files).filter((f) => /^ppt\/charts\/chart\d+\.xml$/.test(f))) {
    const c = await zip.file(f).async("string");
    zip.file(f, c.replace(/<c:crossesAt val="autoZero"\/>/g, '<c:crosses val="autoZero"/>'));
  }
  // repack without folder entries (they break opening the file through some cloud services)
  const out = new JSZip();
  for (const [name, entry] of Object.entries(zip.files)) {
    if (!entry.dir) out.file(name, await entry.async("nodebuffer"), { createFolders: false });
  }
  fs.writeFileSync(file, await out.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT);
  console.log(`Wrote ${path.relative(ROOT, OUT)}`);
})();
