"""Export the slices of released results that the project page charts draw.

The page renders its charts in the browser from site/data/chart_data.json, so the
web figures read the same result files as paper/preprint/make_figures.py and
cannot drift from them. Run after any change under results/:

    python scripts/50_export_site_chart_data.py
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RESULTS = ROOT / "results"
OUT = ROOT / "site" / "data" / "chart_data.json"


def load(rel):
    return json.loads((RESULTS / rel).read_text())


def main():
    seed42 = load("seed42/full_report_v2.json")
    # Token runs are named like "Always-Expand (always_expand_tokenmeasured500)"; keep the method part.
    tokens = {"Dense-Only": 0.0}
    for run in seed42["measured_token_runs"]:
        tokens[run["method"].split(" (")[0]] = run["avg_total_tokens_per_query"]

    sweep = [
        {"threshold": r["threshold"], "recall5": r["recall@5"], "expanded": r["expanded"] / r["n"]}
        for r in seed42["threshold_sweep"]
    ]

    headroom = [
        {"seed": s["seed"], "dense": s["dense_recall"], "always": s["always_expand_recall"], "oracle": s["oracle_recall"]}
        for s in load("gate_calibration/gate_headroom_diagnostics.json")["seed_reports"]
    ]

    paired = load("multiseed/multiseed_paired_tests.json")

    data = {
        "source": {
            "tokens": "results/seed42/full_report_v2.json#measured_token_runs",
            "sweep": "results/seed42/full_report_v2.json#threshold_sweep",
            "headroom": "results/gate_calibration/gate_headroom_diagnostics.json",
            "paired": "results/multiseed/multiseed_paired_tests.json",
        },
        "tokens_per_query": tokens,
        "threshold_sweep": sweep,
        "headroom": headroom,
        "paired_tests": {"p_value_definition": paired["p_value_definition"], "rows": paired["rows"]},
    }

    # Self-check: every chart needs complete data, so fail loudly rather than draw a partial figure.
    assert {"Selective-QE", "Always-Expand", "Random-Gated-Expansion"} <= tokens.keys(), tokens.keys()
    assert len(sweep) >= 5 and len(headroom) == 8, (len(sweep), len(headroom))
    assert all("p_holm" in r for r in paired["rows"]), "paired tests lack Holm p"

    OUT.write_text(json.dumps(data, indent=1) + "\n")
    print("wrote", OUT.relative_to(ROOT))


if __name__ == "__main__":
    main()
