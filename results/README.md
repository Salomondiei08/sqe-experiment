# Experiment results

Result artifacts are grouped by purpose instead of being spread across the
repository root.

## Independent memory-index runs

- `seed42/` through `seed49/` - one independently rebuilt memory store and
  index per seed.

## Aggregated analysis

- `multiseed/` - eight-seed reports, paired tests, and win/loss analysis.
- `expansion_baselines/` - per-seed Query2doc and RM3-style BM25 summaries.
  Per-query rankings, generation token counts, and example IDs are released
  in [the Hugging Face dataset](https://huggingface.co/datasets/TheReinventGuy/sqe-experiment/tree/main/results)
  and archived in `~/sqe_runs/baselines_v2` on server9.
- `gate_calibration/` - gate diagnostics and held-out threshold checks.
- `tokenmeasured_seed42/` - measured token and latency reruns.

The scripts accept the same grouped paths and the paper links to these
directories directly. Detailed raw memory stores are intentionally not part of
this public code release.

## Recompute the preprint's eight-seed analyses

For each seed 42–49, stage the detailed JSONL files from
`results/results_500_memory_seed<seed>` in the Hugging Face dataset checkout
under `<combined-run-root>/results/seed<seed>`. Script 49 produces the
three additional expansion baselines. It uses examples from the next seed, wrapping from 49 to 42.
Use `--only_rm3` to refresh RM3 in an existing baseline output directory
using the rebuilt index without calling an LLM.

```bash
seeds=42,43,44,45,46,47,48,49
python scripts/09_make_multiseed_report.py --root "$combined_run_root" \
  --seed_family independent_memory --seeds "$seeds"
python scripts/11_make_multiseed_paired_tests.py --root "$combined_run_root" \
  --seed_family independent_memory --seeds "$seeds"
python scripts/48_task_disjoint_gate_study.py --features_dir results/qpp_features \
  --results_root "$hf_dataset_checkout/results"
```

Scripts 09 and 11 write to the combined run root. The paired test should
contain nine contrasts with 4,000 aligned query rows each.
