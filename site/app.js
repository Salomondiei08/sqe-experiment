// Renders the released multi-seed report (data/multiseed_report.json).
// Every number shown by this script is read from that file at load time.
const state = { report: null, metric: "recall@5", seed: "all" };

const methods = ["Dense-Only", "BM25-Only", "Hybrid-RRF", "Paraphrases-Only", "HyDE-Traces-Only", "Always-Expand", "Random-Gated-Expansion", "Selective-QE"];
const names = { "Dense-Only": "Dense-Only", "BM25-Only": "BM25-Only", "Hybrid-RRF": "Hybrid-RRF", "Paraphrases-Only": "Paraphrases", "HyDE-Traces-Only": "HyDE-Traces", "Always-Expand": "Always-Expand", "Random-Gated-Expansion": "Random gate", "Selective-QE": "SQE" };

async function loadData() {
  const response = await fetch("./data/multiseed_report.json");
  if (!response.ok) throw Error("Could not load released report");
  state.report = await response.json();
  renderAll();
}

/** Mean of a metric over all seeds (or one seed). */
function mean(method, metric, seed = "all") {
  const rows = state.report.seed_reports.filter((x) => seed === "all" || String(x.seed) === seed);
  return rows.reduce((sum, x) => sum + (x.methods[method]?.[metric] || 0), 0) / rows.length;
}

const pct = (value) => `${(value * 100).toFixed(1)}%`;

function renderChart() {
  const el = document.querySelector("#method-chart");
  const values = methods.map((method) => ({ method, value: mean(method, state.metric) }));
  const max = Math.max(...values.map((x) => x.value), 0.01);
  el.innerHTML = values
    .map((x) => {
      const highlight = x.method === "Selective-QE" ? "highlight" : x.method === "Random-Gated-Expansion" ? "control" : "";
      return `<div class="bar-row"><span class="bar-label">${names[x.method]}</span><span class="bar-track"><span class="bar ${highlight}" style="width:${Math.max(3, (x.value / max) * 100)}%"></span></span><span class="bar-value">${pct(x.value)}</span></div>`;
    })
    .join("");
}

function renderTable() {
  const el = document.querySelector("#seed-table");
  const rows = state.report.seed_reports.filter((x) => state.seed === "all" || String(x.seed) === state.seed);
  el.innerHTML =
    `<div class="seed-row head"><span>Seed</span><span>Dense</span><span>SQE</span><span>Δ</span></div>` +
    rows
      .map((x) => {
        const dense = x.methods["Dense-Only"]["recall@5"];
        const sqe = x.methods["Selective-QE"]["recall@5"];
        const delta = (sqe - dense) * 100;
        return `<div class="seed-row"><strong>${x.seed}</strong><span>${pct(dense)}</span><span>${pct(sqe)}</span><span class="metric-delta ${delta >= 0 ? "up" : "down"}">${delta >= 0 ? "+" : ""}${delta.toFixed(1)}</span></div>`;
      })
      .join("");
}

function renderAll() {
  renderChart();
  renderTable();
}

document.querySelector("#metric-select").addEventListener("change", (event) => {
  state.metric = event.target.value;
  renderChart();
});
document.querySelector("#seed-select").addEventListener("change", (event) => {
  state.seed = event.target.value;
  renderTable();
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

loadData().catch((error) => {
  document.querySelector("#method-chart").innerHTML =
    '<p class="data-note">The released result file could not be loaded in this preview. Use the repository links below to inspect the source JSON.</p>';
  console.error(error);
});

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
const CHART_NAMES = { "Selective-QE": "SQE", "Random-Gated-Expansion": "Random gate", "Always-Expand": "Always expand", "Dense-Only": "Dense only", "Paraphrases-Only": "Paraphrases only", "HyDE-Traces-Only": "Traces only", "Hybrid-RRF": "Hybrid-RRF" };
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
    body += txt(120, y + 5, CHART_NAMES[m], `label ${tone(m)}-text`, "end");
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
    body += `<circle class="${tone(m)} point" cx="${px}" cy="${py}" r="6"/>` + txt(px + dx, py + dy, CHART_NAMES[m], `label ${tone(m)}-text`, anchor);
  });
  body += `<line class="axis" x1="64" y1="262" x2="500" y2="262"/>`;
  body += txt(282, 312, "LLM tokens per query (measured, seed 42)", "axis-title", "middle");
  body += `<text class="axis-title" transform="translate(16 140) rotate(-90)" text-anchor="middle">Recall@5 (%)</text>`;
  return svg(520, 320, body);
}

/** Figure 5: seed-42 threshold sweep, Recall@5 (line) over share of queries expanded (area). */
function chartSweep(data) {
  const rows = data.threshold_sweep;
  const x = scale(0.45, 0.8, 64, 470);
  const y = scale(67.5, 70.5, 262, 24);
  const ya = scale(0, 1, 262, 24);
  const area = `M${x(rows[0].threshold)},262 ` + rows.map((r) => `L${x(r.threshold)},${ya(r.expanded)}`).join(" ") + ` L${x(rows.at(-1).threshold)},262 Z`;
  let body = `<path class="area" d="${area}"/>`;
  [68, 69, 70].forEach((t) => (body += `<line class="grid" x1="64" y1="${y(t)}" x2="470" y2="${y(t)}"/>` + txt(54, y(t) + 4, t, "tick", "end")));
  [0, 50, 100].forEach((t) => (body += txt(480, ya(t / 100) + 4, `${t}%`, "tick")));
  [0.5, 0.6, 0.7, 0.8].forEach((t) => (body += txt(x(t), 284, t.toFixed(2), "tick", "middle")));
  body += `<line class="tau" x1="${x(0.65)}" y1="16" x2="${x(0.65)}" y2="262"/>` + txt(x(0.65) + 6, 18, "τ = 0.65", "tau-text");
  body += `<polyline class="line" points="${rows.map((r) => `${x(r.threshold)},${y(r.recall5 * 100)}`).join(" ")}"/>`;
  body += rows.map((r) => `<circle class="c-ink" cx="${x(r.threshold)}" cy="${y(r.recall5 * 100)}" r="3.5"/>`).join("");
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

async function renderFigures() {
  const response = await fetch("./data/chart_data.json");
  if (!response.ok) throw Error("Could not load chart data");
  const data = await response.json();
  // The multiseed report loads in parallel; give up after 5 s so the PNG fallback can show.
  for (let waited = 0; !state.report; waited += 50) {
    if (waited > 5000) throw Error("Multiseed report did not load");
    await new Promise((r) => setTimeout(r, 50));
  }
  document.querySelector("#chart-multiseed").innerHTML = chartMultiseed(state.report);
  document.querySelector("#chart-cost").innerHTML = chartCost(data);
  document.querySelector("#chart-sweep").innerHTML = chartSweep(data);
  document.querySelector("#chart-headroom").innerHTML = chartHeadroom(data);
  renderPaired(data);
}

renderFigures().catch((error) => {
  // Fall back to the paper PNGs so the figures never disappear.
  [["chart-multiseed", "multiseed_recall5"], ["chart-cost", "cost_quality"], ["chart-sweep", "threshold_sweep"], ["chart-headroom", "gate_headroom"]].forEach(([id, png]) => {
    document.querySelector(`#${id}`).innerHTML = `<img src="./assets/${png}.png" alt="">`;
  });
  console.error(error);
});
