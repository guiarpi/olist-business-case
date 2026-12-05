// build_summary.js
// Builds docs/executive_summary.docx (one page, US Letter) from results/*.csv,
// the same numbers as the deck and dashboard.
//
//   npm install && npm run summary

const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, BorderStyle, LevelFormat, Footer, ExternalHyperlink,
} = require("docx");
const { ROOT, csv, by, n, p2 } = require("./results");

const OUT = path.join(ROOT, "docs", "executive_summary.docx");

// ---------- data ----------
const overview = csv("01_overview_1")[0];
const conc = csv("02_seller_profitability_2")[0];
const risk = by(csv("02_seller_profitability_3"), "risk_status");
const routeType = by(csv("03_late_delivery_drivers_2"), "route_type");
const routes = by(csv("03_late_delivery_drivers_3"), "route");
const reviews = by(csv("04_review_score_drivers_1"), "delivery");
const freq = by(csv("05_customer_segments_2"), "frequency");
const second = csv("05_customer_segments_3")[0];
const firstReview = by(csv("05_customer_segments_4"), "first_order_review");
const act = by(csv("06_seller_activation_1"), "delivered_orders_band");
const pre2018 = csv("06_seller_activation_3")[0];

const onTime = reviews["on time"], late = reviews.late;
const reviewGap = (onTime.avg_review_score - late.avg_review_score).toFixed(2);

// ---------- style ----------
const NAVY = "21295C", BLUE = "065A82", CORAL = "E8654A", GREY = "5B6B82", TILE = "F4F6F9";
const HEAD = "Cambria", BODY = "Calibri";
const PAGE_W = 12240, MARGIN = 1080, CONTENT_W = PAGE_W - 2 * MARGIN; // US Letter, 0.75in margins

const t = (text, opts = {}) => new TextRun({ text, ...opts });
const h = (text) => new Paragraph({ heading: "Heading1", children: [t(text)] });
const para = (runs, opts = {}) => new Paragraph({ children: typeof runs === "string" ? [t(runs)] : runs, ...opts });
const bullet = (lead, rest) => new Paragraph({ numbering: { reference: "bullets", level: 0 }, children: [t(lead, { bold: true }), t(rest)] });
const numbered = (lead, rest) => new Paragraph({ numbering: { reference: "steps", level: 0 }, children: [t(lead, { bold: true }), t(rest)] });

// KPI tiles
const tiles = [
  [`R$ ${(overview.total_gmv / 1e6).toFixed(2)}M`, "GMV, 2016–2018", NAVY],
  [p2(overview.pct_late_of_delivered), "of delivered orders late", CORAL],
  [p2(risk.insufficient_history.pct_of_sellers), "of sellers with < 5 deliveries", CORAL],
  [p2(conc.pct_revenue_top5pct_sellers), "of GMV from the top 5% of sellers", NAVY],
];
const tileW = Math.floor(CONTENT_W / tiles.length);
const noBorder = { style: BorderStyle.SINGLE, size: 24, color: "FFFFFF" };
const kpiTable = new Table({
  width: { size: tileW * tiles.length, type: WidthType.DXA },
  columnWidths: tiles.map(() => tileW),
  rows: [new TableRow({
    children: tiles.map(([value, label, color]) => new TableCell({
      width: { size: tileW, type: WidthType.DXA },
      shading: { type: ShadingType.CLEAR, fill: TILE, color: "auto" },
      borders: { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder },
      margins: { top: 140, bottom: 140, left: 120, right: 120 },
      children: [
        para([t(value, { font: HEAD, bold: true, size: 36, color })], { alignment: AlignmentType.CENTER, spacing: { after: 40 } }),
        para([t(label, { size: 18, color: GREY })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } }),
      ],
    })),
  })],
});

// ---------- document ----------
const doc = new Document({
  creator: "guiarpi",
  lastModifiedBy: "guiarpi",
  title: "Olist Seller Growth Strategy: Executive Summary",
  subject: "Seller revenue, delivery reliability, reviews and customers on the Olist marketplace",
  styles: {
    default: { document: { run: { font: BODY, size: 21 }, paragraph: { spacing: { after: 100, line: 264 } } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { font: HEAD, size: 40, bold: true, color: NAVY }, paragraph: { spacing: { before: 0, after: 40 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: HEAD, size: 26, bold: true, color: BLUE }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 0 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 260 } } } }] },
      { reference: "steps", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 300 } } } }] },
    ],
  },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 15840 }, margin: { top: 1000, bottom: 900, left: MARGIN, right: MARGIN } } },
    footers: {
      default: new Footer({ children: [para([
        t("Full analysis, SQL and every number: ", { size: 16, color: GREY }),
        new ExternalHyperlink({ link: "https://github.com/guiarpi/olist-business-case", children: [t("github.com/guiarpi/olist-business-case", { size: 16, color: BLUE, underline: {} })] }),
      ])] }),
    },
    children: [
      para("Olist Seller Growth Strategy", { style: "Title" }),
      para([t(`Executive summary  ·  Olist public dataset, ${n(overview.total_orders)} orders, 2016–2018`, { color: GREY, size: 20 })], { spacing: { after: 200 } }),
      kpiTable,

      h("The ask"),
      para("Advise Olist, a Brazilian marketplace for small sellers, on seller growth: which sellers drive revenue, what drives late deliveries and bad reviews, and what to do about it."),

      h("What we found"),
      bullet("Revenue rests on a few sellers. ", `The top 5% bring ${p2(conc.pct_revenue_top5pct_sellers)} of GMV and the top 20% bring ${p2(conc.pct_revenue_top20pct_sellers)}. Losing a handful of them outweighs every other risk found.`),
      bullet(`${Math.round(risk.insufficient_history.pct_of_sellers)}% of sellers never build a track record. `, `${n(risk.insufficient_history.n_sellers)} sellers have fewer than 5 delivered orders, and ${n(act["1"].n_sellers)} sold exactly once. This isn't only newcomers: ${pre2018.pct_below_5_deliveries}% of sellers who joined before 2018 never reached 5 either. Activation, not seller quality, is the bigger seller-side problem: only ${n(risk.at_risk.n_sellers)} sellers with enough history are at risk, bringing ${p2(risk.at_risk.pct_of_revenue)} of revenue.`),
      bullet("Late delivery is the biggest lever on reviews. ", `On-time orders average ${onTime.avg_review_score.toFixed(2)} (${p2(onTime.pct_negative_review)} negative); late orders average ${late.avg_review_score.toFixed(2)} (${p2(late.pct_negative_review)} negative). That's a ${reviewGap}-point gap.`),
      bullet("Lateness follows the route, not the seller. ", `São Paulo sellers are ${p2(routes["SP -> SP"].pct_late)} late inside SP but ${p2(routes["SP -> RJ"].pct_late)} late to Rio and ${p2(routes["SP -> BA"].pct_late)} to Bahia, while Rio sellers delivering in Rio are ${p2(routes["RJ -> RJ"].pct_late)} late. Interstate orders run ${p2(routeType.interstate.pct_late)} late vs ${p2(routeType["same state"].pct_late)} in-state.`),
      bullet(`${Number(freq[1].pct_of_customers).toFixed(1)}% of customers buy once. `, `Only ${p2(second.pct_excl_same_day)} order again within 90 days, and a bad first experience barely changes that (${p2(firstReview["negative (1-2)"].pct_placed_second_order)} return after a negative first review vs ${p2(firstReview["positive (4-5)"].pct_placed_second_order)} after a positive one). Better delivery alone won't create repeat buyers.`),

      h("Recommendation"),
      numbered("Fix the interstate lanes ", `out of São Paulo to RJ, BA and ES: carrier SLAs and delivery estimates that reflect the route.`),
      numbered("Activate new sellers: ", "get each one to 5 deliveries with onboarding, listing review and first-sale visibility, tracked as a KPI."),
      numbered("Protect the top 5% ", "with account management, where the revenue risk sits."),
      numbered("Remediate the at-risk sellers ", `(${n(risk.at_risk.n_sellers)}, ${p2(risk.at_risk.late_rate_pct)} late) with a delivery SLA plan: low effort, little revenue at stake.`),
      para([t("Next, a tested second-order program for recent one-time buyers. The full ranking is in docs/recommendation_matrix.md; the KPIs to track are in docs/kpi_framework.md.", { color: GREY })], { spacing: { before: 60 } }),

      h("A note on data quality"),
      para([t("Six data issues were found and fixed at the source before these results were final: an inflated revenue join, inverted and then arbitrary customer scoring, same-day deliveries counted as late, sellers judged on 1–3 orders, and a query that counted sellers with no deliveries as “50%+ late”. Each fix has a test that guards it; details are in docs/requirements.md.", { italics: true })]),
    ],
  }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT, buf);
  console.log(`Wrote ${path.relative(ROOT, OUT)}`);
});
