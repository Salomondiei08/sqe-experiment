"""Evaluate expansion gates with task-disjoint leave-one-seed-out tuning.

Per query, the gated outcome is the executed Always-Expand Recall@5 hit when the
gate fires and the executed Dense-Only hit otherwise (the same recombination as
the headroom analysis). For each held-out seed, the gate threshold and direction
are tuned on the other seeds after removing every training row whose source task
appears in the held-out seed, so no SWE-smith task is seen at tuning and test.

Each gate is compared with Dense-Only and with the exact expected Recall@5 of a
random gate that expands the same number of held-out queries. Uncertainty is a
seed-level paired bootstrap (resampling the 8 held-out seeds), which respects
the dependence between queries of one seed. The report also includes a
two-sided seedwise sign test with Bonferroni correction across the seven
features. Both views are exploratory because the seed stores overlap.

Usage:
    python scripts/48_task_disjoint_gate_study.py \
        --features_dir ~/sqe_runs/qpp \
        --results_root ~/sqe_runs/hf_dataset/results \
        --output results/gate_calibration/task_disjoint_gate_study.json \
        --table_output paper/tables/task_disjoint_gates.tex
"""

import argparse
import json
from math import comb
from pathlib import Path

import numpy as np

SEEDS = list(range(42, 50))
FEATURES = ["top1", "margin", "nqc", "wig", "smv", "bm25_top1", "agreement_at10"]


def read_jsonl(path):
    with open(path) as f:
        return [json.loads(line) for line in f if line.strip()]


def hit5(row):
    return float(row["target_id"] in row["retrieved_ids"][:5])


def load_seed(features_dir, results_root, seed):
    feats = {r["query_id"]: r for r in read_jsonl(features_dir / f"seed{seed}_features.jsonl")}
    res = results_root / f"results_500_memory_seed{seed}"
    dense = {r["query_id"]: hit5(r) for r in read_jsonl(res / "dense_only_detailed.jsonl")}
    expand = {r["query_id"]: hit5(r) for r in read_jsonl(res / "always_expand_detailed.jsonl")}
    rows = []
    for qid, f in feats.items():
        rows.append({**f, "seed": seed, "dense": dense[qid], "expand": expand[qid]})
    return rows


def gated_recall(rows, values, threshold, below):
    fire = values < threshold if below else values > threshold
    out = np.where(fire, [r["expand"] for r in rows], [r["dense"] for r in rows])
    return float(out.mean()), fire


def tune(rows, feature):
    """Pick the threshold and direction that maximise Recall@5 on training rows."""
    values = np.array([r[feature] for r in rows])
    best = (-1.0, None, True)
    for q in np.linspace(0, 1, 101):
        threshold = float(np.quantile(values, q))
        for below in (True, False):
            recall, _ = gated_recall(rows, values, threshold, below)
            if recall > best[0]:
                best = (recall, threshold, below)
    return best[1], best[2]


def evaluate(all_rows, feature):
    per_seed = []
    for seed in SEEDS:
        test = [r for r in all_rows if r["seed"] == seed]
        test_tasks = {r["task_id"] for r in test}
        train = [r for r in all_rows if r["seed"] != seed and r["task_id"] not in test_tasks]
        threshold, below = tune(train, feature)
        values = np.array([r[feature] for r in test])
        recall, fire = gated_recall(test, values, threshold, below)
        dense = np.array([r["dense"] for r in test])
        expand = np.array([r["expand"] for r in test])
        # Exact expectation of a random gate that expands the same number of queries.
        rate = fire.mean()
        random_recall = float(dense.mean() + rate * (expand - dense).mean())
        per_seed.append({
            "seed": seed,
            "n_train": len(train),
            "threshold": threshold,
            "expand_below": below,
            "expand_rate": float(rate),
            "recall5": recall,
            "dense_recall5": float(dense.mean()),
            "random_recall5": random_recall,
        })
    return per_seed


def seed_bootstrap(diffs, n=10000, seed=0):
    rng = np.random.default_rng(seed)
    diffs = np.asarray(diffs)
    means = rng.choice(diffs, size=(n, len(diffs)), replace=True).mean(axis=1)
    lo, hi = np.quantile(means, [0.025, 0.975])
    p = min(1.0, 2 * min((means <= 0).mean(), (means >= 0).mean()))
    return float(diffs.mean()), float(lo), float(hi), float(p)


def main(args):
    features_dir = Path(args.features_dir).expanduser()
    results_root = Path(args.results_root).expanduser()
    all_rows = [r for seed in SEEDS for r in load_seed(features_dir, results_root, seed)]

    report = {"seeds": SEEDS, "n_rows": len(all_rows), "gates": {}}
    # Oracle bound on the same recombined rows.
    oracle = [max(r["dense"], r["expand"]) for r in all_rows]
    report["oracle_recall5"] = float(np.mean(oracle))
    report["dense_recall5"] = float(np.mean([r["dense"] for r in all_rows]))
    report["always_expand_recall5"] = float(np.mean([r["expand"] for r in all_rows]))

    for feature in FEATURES:
        per_seed = evaluate(all_rows, feature)
        vs_dense = seed_bootstrap([s["recall5"] - s["dense_recall5"] for s in per_seed])
        random_diffs = [s["recall5"] - s["random_recall5"] for s in per_seed]
        vs_random = seed_bootstrap(random_diffs)
        wins = sum(delta > 1e-12 for delta in random_diffs)
        losses = sum(delta < -1e-12 for delta in random_diffs)
        non_ties = wins + losses
        sign_tail = sum(comb(non_ties, k) for k in range(min(wins, losses) + 1))
        sign_p = min(1.0, 2 * sign_tail / 2**non_ties)
        report["gates"][feature] = {
            "per_seed": per_seed,
            "mean_expand_rate": float(np.mean([s["expand_rate"] for s in per_seed])),
            "mean_train_rows": float(np.mean([s["n_train"] for s in per_seed])),
            "vs_dense": dict(zip(["delta", "ci_low", "ci_high", "p"], vs_dense)),
            "vs_random": dict(zip(["delta", "ci_low", "ci_high", "p"], vs_random)),
            "sign_test_vs_random": {
                "wins": wins, "losses": losses, "ties": len(per_seed) - non_ties,
                "p": sign_p, "p_bonferroni": min(1.0, len(FEATURES) * sign_p),
            },
        }

    # Check whether small differences in the recomputed rankings drive the SMV result.
    matched_rows = [row for row in all_rows if row["dense_matches_archived"]]
    matched_smv = evaluate(matched_rows, "smv")
    matched_diffs = [row["recall5"] - row["random_recall5"] for row in matched_smv]
    report["smv_matching_rankings_only"] = {
        "n_rows": len(matched_rows),
        "wins": int(sum(delta > 1e-12 for delta in matched_diffs)),
        "delta_vs_random": float(np.mean(matched_diffs)),
    }

    out = Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=2))

    lines = [
        r"\begin{tabular}{lrrrr}",
        r"\toprule",
        r"Gate feature & Expand \% & $\Delta$ vs Dense & $\Delta$ vs Random & Adjusted sign $p$ \\",
        r"\midrule",
    ]
    for feature in FEATURES:
        g = report["gates"][feature]
        d, r = g["vs_dense"], g["vs_random"]
        lines.append(
            f"{feature.replace('_', r'\_')} & {100 * g['mean_expand_rate']:.1f} & "
            f"{100 * d['delta']:+.1f} [{100 * d['ci_low']:+.1f}, {100 * d['ci_high']:+.1f}] & "
            f"{100 * r['delta']:+.1f} [{100 * r['ci_low']:+.1f}, {100 * r['ci_high']:+.1f}] & "
            f"{g['sign_test_vs_random']['p_bonferroni']:.3f} \\\\"
        )
    lines += [r"\bottomrule", r"\end{tabular}", ""]
    Path(args.table_output).write_text("\n".join(lines))
    print(json.dumps({k: {"vs_dense": v["vs_dense"], "vs_random": v["vs_random"]} for k, v in report["gates"].items()}, indent=1))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--features_dir", required=True)
    parser.add_argument("--results_root", required=True)
    parser.add_argument("--output", default="results/gate_calibration/task_disjoint_gate_study.json")
    parser.add_argument("--table_output", default="paper/tables/task_disjoint_gates.tex")
    main(parser.parse_args())
