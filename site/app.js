// The explorer and figures read the committed exports of the experiment results.
const state = { report: null, metric: "recall@5", seed: "all" };

const names = {
  "Selective-QE": "SQE", "Dense-Only": "Dense only", "Always-Expand": "Always expand",
  "Random-Gated-Expansion": "Random gate", "Paraphrases-Only": "Paraphrases only",
  "HyDE-Traces-Only": "Traces only", "Hybrid-RRF": "Hybrid RRF", "BM25-Only": "BM25 only",
  "Query2doc-Dense": "Query2doc Dense", "Query2doc-BM25": "Query2doc BM25", "RM3-BM25": "RM3-style BM25",
};
const metricSelect = document.querySelector("#metric-select");

/** Read a site export and reject failed fetches before rendering partial results. */
async function loadJson(name) {
  const response = await fetch(`./data/${name}.json`);
  if (!response.ok) throw Error(`Could not load ${name}`);
  return response.json();
}

/** Fetch the archived mean or a single seed's metric. */
function mean(method, metric, seed = "all") {
  if (seed === "all") return state.report.aggregate[method]?.[`${metric}_mean`];
  return state.report.seed_reports.find((row) => String(row.seed) === seed)?.methods[method]?.[metric];
}

const pct = (value) => `${(value * 100).toFixed(1)}%`;

function renderChart() {
  const el = document.querySelector("#method-chart");
  const values = Object.keys(names)
    .map((method) => ({ method, value: mean(method, state.metric, state.seed) }))
    .filter(({ value }) => Number.isFinite(value))
    .sort((left, right) => right.value - left.value);
  document.querySelector("#comparison-context").textContent =
    state.seed === "all" ? "(8-seed mean)" : `(seed ${state.seed})`;
  el.innerHTML = values
    .map((x) => {
      const highlight = x.method === "Selective-QE" ? "highlight" : x.method === "Random-Gated-Expansion" ? "control" : "";
      return `<div class="bar-row"><span class="bar-label">${names[x.method]}</span><span class="bar-track"><span class="bar ${highlight}" style="width:${x.value * 100}%"></span></span><span class="bar-value">${pct(x.value)}</span></div>`;
    })
    .join("");
}

function renderTable() {
  const el = document.querySelector("#seed-table");
  document.querySelector("#metric-context").textContent = `(${metricSelect.selectedOptions[0].textContent})`;
  const rows = state.report.seed_reports.filter((x) => state.seed === "all" || String(x.seed) === state.seed);
  el.innerHTML =
    `<div class="seed-row head"><span>Seed</span><span>Dense</span><span>SQE</span><span>Δ</span></div>` +
    rows
      .map((x) => {
        const dense = x.methods["Dense-Only"][state.metric];
        const sqe = x.methods["Selective-QE"][state.metric];
        const delta = (sqe - dense) * 100;
        return `<div class="seed-row"><strong>${x.seed}</strong><span>${pct(dense)}</span><span>${pct(sqe)}</span><span class="metric-delta ${delta >= 0 ? "up" : "down"}">${delta >= 0 ? "+" : ""}${delta.toFixed(1)}</span></div>`;
      })
      .join("");
}

function renderAll() {
  if (!state.report) return;
  renderChart();
  renderTable();
}

metricSelect.addEventListener("change", (event) => {
  state.metric = event.target.value;
  renderAll();
});
document.querySelector("#seed-select").addEventListener("change", (event) => {
  state.seed = event.target.value;
  renderAll();
});
document.querySelector("#copy-citation").addEventListener("click", async () => {
  const status = document.querySelector("#copy-status");
  try {
    await navigator.clipboard.writeText(document.querySelector("#citation").textContent);
    status.textContent = "Copied";
  } catch {
    status.textContent = "Select the text to copy";
  }
  setTimeout(() => (status.textContent = ""), 2200);
});

const mobileMenu = document.querySelector(".mobile-menu");
mobileMenu.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
  mobileMenu.open = false;
}));

// Theme toggle: follows the system until the visitor picks one; the pick is remembered when storage allows.
const themeButton = document.querySelector("#theme-toggle");
function currentTheme() {
  return document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
}
function syncThemeButton() {
  const next = currentTheme() === "dark" ? "light" : "dark";
  themeButton.setAttribute("aria-label", `Switch to ${next} theme`);
  document.documentElement.dataset.theme = currentTheme();
}
themeButton.addEventListener("click", () => {
  const next = currentTheme() === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("sqe-theme", next); } catch {}
  syncThemeButton();
});
syncThemeButton();

// ---------------------------------------------------------------------------
// Web versions of the paper figures. Drawn as SVG from the released results
// (data/multiseed_report.json and data/chart_data.json, exported by
// scripts/50_export_site_chart_data.py) so they follow the page theme.
// Colour meaning: teal = SQE, amber = the gate (random gate, τ, oracle gate).
// ---------------------------------------------------------------------------
const CHART_ORDER = ["Selective-QE", "Random-Gated-Expansion", "Always-Expand", "Dense-Only", "Paraphrases-Only", "HyDE-Traces-Only", "Hybrid-RRF"];
const tone = (m) => (m === "Selective-QE" ? "c-sqe" : m === "Random-Gated-Expansion" ? "c-gate" : "c-base");
const scale = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
const txt = (x, y, s, cls = "", anchor = "start") => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${s}</text>`;

/** Figure 2: Recall@5 per seed (dots) and mean (tick) for each method. */
function chartMultiseed(report) {
  const x = scale(58, 77, 130, 455);
  const dense = mean("Dense-Only", "recall@5") * 100;
  let body = `<line class="ref" x1="${x(dense)}" y1="8" x2="${x(dense)}" y2="262"/>`;
  CHART_ORDER.forEach((m, i) => {
    const y = 24 + i * 34;
    const vals = report.seed_reports.map((s) => s.methods[m]["recall@5"] * 100);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    body += txt(120, y + 5, names[m], `label ${tone(m)}-text`, "end");
    body += vals.map((v) => `<circle class="${tone(m)} dot" cx="${x(v)}" cy="${y}" r="4"/>`).join("");
    body += `<rect class="${tone(m)}" x="${x(avg) - 2}" y="${y - 12}" width="4" height="24" rx="1"/>`;
    body += txt(468, y + 5, avg.toFixed(1), `value ${tone(m)}-text`);
  });
  [60, 65, 70, 75].forEach((t) => (body += txt(x(t), 290, t, "tick", "middle") + `<line class="grid" x1="${x(t)}" y1="262" x2="${x(t)}" y2="268"/>`));
  body += `<line class="axis" x1="130" y1="262" x2="455" y2="262"/>` + txt(292, 314, "Recall@5 (%)", "axis-title", "middle");
  return svg(520, 322, body);
}

/** Figure 3: measured tokens per query (seed 42) against 8-seed mean Recall@5. */
function chartCost(data) {
  const x = scale(0, 1000, 64, 500);
  const y = scale(63, 70.5, 262, 18);
  let body = "";
  [64, 66, 68, 70].forEach((t) => (body += `<line class="grid" x1="64" y1="${y(t)}" x2="500" y2="${y(t)}"/>` + txt(54, y(t) + 4, t, "tick", "end")));
  [0, 250, 500, 750, 1000].forEach((t) => (body += txt(x(t), 284, t, "tick", "middle")));
  // Label offsets keep the crowded 400-token cluster readable.
  const place = { "Selective-QE": [-10, -12, "end"], "Random-Gated-Expansion": [10, 18, "start"], "Always-Expand": [-10, -12, "end"], "Dense-Only": [10, -10, "start"], "Paraphrases-Only": [10, 18, "start"], "HyDE-Traces-Only": [-10, -12, "end"] };
  Object.entries(place).forEach(([m, [dx, dy, anchor]]) => {
    const px = x(data.tokens_per_query[m]);
    const py = y(mean(m, "recall@5") * 100);
    body += `<circle class="${tone(m)} point" cx="${px}" cy="${py}" r="6"/>` + txt(px + dx, py + dy, names[m], `label ${tone(m)}-text`, anchor);
  });
  body += `<line class="axis" x1="64" y1="262" x2="500" y2="262"/>`;
  body += txt(282, 312, "LLM tokens per query (measured, seed 42)", "axis-title", "middle");
  body += `<text class="axis-title" transform="translate(16 140) rotate(-90)" text-anchor="middle">Recall@5 (%)</text>`;
  return svg(520, 320, body);
}

/** Figure 5: seed-42 threshold sweep, Recall@5 (line) over share of queries expanded (area). */
function chartSweep(rows, selected) {
  const x = scale(0.45, 0.8, 64, 470);
  const y = scale(67.5, 70.5, 262, 24);
  const ya = scale(0, 1, 262, 24);
  const area = `M${x(rows[0].threshold)},262 ` + rows.map((r) => `L${x(r.threshold)},${ya(r.expanded)}`).join(" ") + ` L${x(rows.at(-1).threshold)},262 Z`;
  let body = `<path class="area" d="${area}"/>`;
  [68, 69, 70].forEach((t) => (body += `<line class="grid" x1="64" y1="${y(t)}" x2="470" y2="${y(t)}"/>` + txt(54, y(t) + 4, t, "tick", "end")));
  [0, 50, 100].forEach((t) => (body += txt(480, ya(t / 100) + 4, `${t}%`, "tick")));
  [0.5, 0.6, 0.7, 0.8].forEach((t) => (body += txt(x(t), 284, t.toFixed(2), "tick", "middle")));
  const selectedX = x(selected.threshold);
  body += `<line class="tau" x1="${selectedX}" y1="16" x2="${selectedX}" y2="262"/>`;
  body += `<polyline class="line" points="${rows.map((r) => `${x(r.threshold)},${y(r.recall5 * 100)}`).join(" ")}"/>`;
  body += rows.map((r) => `<circle class="c-ink" cx="${x(r.threshold)}" cy="${y(r.recall5 * 100)}" r="3.5"/>`).join("");
  body += `<circle class="c-gate point" cx="${selectedX}" cy="${y(selected.recall5 * 100)}" r="7"/>`;
  body += `<line class="axis" x1="64" y1="262" x2="470" y2="262"/>`;
  body += txt(267, 312, "Expansion threshold τ", "axis-title", "middle");
  body += `<text class="axis-title" transform="translate(16 143) rotate(-90)" text-anchor="middle">Recall@5 (%)</text>`;
  body += `<text class="axis-title" transform="translate(536 143) rotate(90)" text-anchor="middle">Queries expanded</text>`;
  return svg(548, 320, body);
}

/** Figure 6: held-out half of each seed, dense vs always-expand vs oracle gate. */
function chartHeadroom(data) {
  const seeds = data.headroom;
  const y = scale(60, 78, 262, 40);
  const series = [["dense", "Dense only", "c-kept"], ["always", "Always expand", "c-base"], ["oracle", "Oracle gate", "c-gate"]];
  const group = 432 / seeds.length;
  let body = "";
  [60, 65, 70, 75].forEach((t) => (body += `<line class="grid" x1="64" y1="${y(t)}" x2="500" y2="${y(t)}"/>` + txt(54, y(t) + 4, t, "tick", "end")));
  seeds.forEach((s, i) => {
    const gx = 70 + i * group;
    series.forEach(([key, , cls], j) => {
      const top = y(s[key] * 100);
      body += `<rect class="${cls}" x="${gx + 6 + j * 13}" y="${top}" width="12" height="${262 - top}"/>`;
    });
    body += txt(gx + 25, 284, s.seed, "tick", "middle");
  });
  series.forEach(([, name, cls], j) => (body += `<rect class="${cls}" x="${70 + j * 140}" y="8" width="12" height="12"/>` + txt(88 + j * 140, 19, name, "label")));
  body += `<line class="axis" x1="64" y1="262" x2="500" y2="262"/>`;
  body += txt(282, 312, "Memory-index seed (held-out half)", "axis-title", "middle");
  body += `<text class="axis-title" transform="translate(16 151) rotate(-90)" text-anchor="middle">Recall@5 (%)</text>`;
  return svg(520, 320, body);
}

/** Paired bootstrap table, read from the released JSON (two-sided p, Holm-adjusted). */
function renderPaired(data) {
  const fmtP = (p) => (p < 0.001 ? "&lt;0.001" : p.toFixed(3));
  const pts = (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)}`;
  document.querySelector("#paired-body").innerHTML = data.paired_tests.rows
    .map((r) => `<tr${r.baseline === "Random-Gated-Expansion" ? ' class="key-row"' : ""}><td>${r.baseline}</td><td>${pts(r.delta)}</td><td>[${pts(r.ci_low)}, ${pts(r.ci_high)}]</td><td>${fmtP(r.p_value)}</td><td>${fmtP(r.p_holm)}</td></tr>`)
    .join("");
}

/** Present only the observed sweep points, with the paper cutoff selected initially. */
function mountThresholdExplorer(rows) {
  const slider = document.querySelector("#threshold-slider");
  slider.max = rows.length - 1;
  slider.value = rows.findIndex((row) => row.threshold === 0.65);
  document.querySelector("#threshold-min").textContent = rows[0].threshold.toFixed(2);
  document.querySelector("#threshold-max").textContent = rows.at(-1).threshold.toFixed(2);
  const update = () => {
    const selected = rows[Number(slider.value)];
    const cutoff = selected.threshold.toFixed(2);
    slider.setAttribute("aria-valuetext", cutoff);
    document.querySelector("#threshold-value").value = cutoff;
    document.querySelector("#threshold-recall").textContent = pct(selected.recall5);
    document.querySelector("#threshold-expanded").textContent = pct(selected.expanded);
    document.querySelector("#chart-sweep").innerHTML = chartSweep(rows, selected);
  };
  slider.addEventListener("input", update);
  update();
  document.querySelector("#threshold-interaction").hidden = false;
}

/** Show the exploratory result with its seven-feature multiplicity correction. */
function renderSmv(smv) {
  const values = [
    ["Recall@5 vs. matched random", `+${(smv.delta_vs_random * 100).toFixed(1)} pts`],
    ["Positive seeds", `${smv.positive_seeds}/${smv.seed_count}`],
    ["Queries expanded", pct(smv.expand_rate)],
    ["Adjusted p across seven features", smv.adjusted_p.toFixed(3)],
  ];
  const results = document.querySelector("#smv-results");
  results.innerHTML = values.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("");
  results.hidden = false;
}

async function renderStudy() {
  const [report, data] = await Promise.all([loadJson("multiseed_report"), loadJson("chart_data")]);
  state.report = report;
  renderAll();
  document.querySelector("#chart-multiseed").innerHTML = chartMultiseed(report);
  document.querySelector("#chart-cost").innerHTML = chartCost(data);
  document.querySelector("#chart-headroom").innerHTML = chartHeadroom(data);
  mountThresholdExplorer(data.threshold_sweep);
  renderPaired(data);
  renderSmv(data.smv);
}

renderStudy().catch((error) => {
  // Use the paper figures and linked source when the JSON cannot be loaded.
  ["multiseed_recall5", "cost_quality", "threshold_sweep", "gate_headroom"].forEach((png, index) => {
    const id = ["multiseed", "cost", "sweep", "headroom"][index];
    document.querySelector(`#chart-${id}`).innerHTML = `<img src="./assets/${png}.png" alt="">`;
  });
  document.querySelector("#method-chart").textContent = "The results could not load. Open the linked report to view the metrics.";
  document.querySelector("#paired-body").innerHTML = '<tr><td colspan="5">Open the paired tests in the multi-seed evidence.</td></tr>';
  console.error(error);
});
