---
pretty_name: "SQE: Selective Query-Side Expansion for Agent Memory"
language:
  - en
task_categories:
  - text-retrieval
tags:
  - agent-memory
  - query-expansion
  - retrieval
  - software-engineering-agents
  - swe-smith
  - negative-results
size_categories:
  - 1K<n<10K
---

# SQE: When Does Query Expansion Help Agent Memory?

[Project page](https://salomondiei08.github.io/sqe-experiment/) ·
[Paper (PDF)](https://salomondiei08.github.io/sqe-experiment/assets/sqe-paper.pdf) ·
[Code](https://github.com/Salomondiei08/sqe-experiment) ·
[Contact](mailto:salomon@koreatech.ac.kr)

This dataset accompanies **When Does Query Expansion Help Agent Memory? A
Multi-Seed Study of Selective Expansion and Gate Reliability** (Salomon Diei,
KOREATECH, 2026). It contains the memory stores, evaluation queries, and result
files for reproducing and auditing its retrieval results.

SQE uses 55% fewer generation tokens than Always-Expand in the seed-42
cost rerun. The fixed top-1 gate shows a small, uncertain gain over random
selection across the eight stores.

## Dataset summary

Long-horizon software agents store execution traces and later retrieve them with
natural-language questions. Each memory item here is a single agent step
(thought, action, observation) from the `tool` split of
[SWE-bench/SWE-smith-trajectories](https://huggingface.co/datasets/SWE-bench/SWE-smith-trajectories).
For each of 8 seeds (42–49), a store of 5,000 steps was resampled from a shared
pool of about 16,500 steps, and 500 evaluation targets were sampled from that store.
Each target has one natural-language question, written by an LLM
(Qwen3.6-35B-A3B) that saw the step and was told not to copy identifiers.

## Structure

```
data/
  memory_seed{42..49}/
    memory_store.jsonl      # 5,000 agent steps (the retrieval corpus)
    eval_pairs.jsonl        # 500 query → target pairs
    dataset_manifest.json   # seed, source dataset and split, generator
results/
  results_500_memory_seed{42..49}/   # per-method summaries and per-query rows
  results_multiseed/                 # multi-seed report, paired tests, win/loss
  results_gate_calibration/          # gate diagnostics, QPP features and SMV replay
human_audit/                         # 100-query audit packet (unlabeled)
```

`eval_pairs.jsonl` fields:

| Field | Description |
| --- | --- |
| `query_id` | Query identifier within the seed |
| `query` | Natural-language question used for retrieval |
| `target_episode_id` | ID of the one relevant memory step in `memory_store.jsonl` |
| `target_text` | Text of the target step |

Each seed directory includes the Query2doc-Dense, Query2doc-BM25, and
RM3-style BM25 rankings and a baseline summary. The Query2doc rows record
the generated passage, IDs for the four prompt examples, and provider token
counts. Examples come from another seed and exclude the current query’s
source task. Other example tasks can occur in the evaluated store.

## Headline results

Mean over 8 seeds, % (full tables in the paper and `results/results_multiseed/`).

| Method | Recall@1 | Recall@5 | Recall@10 | Expanded |
| --- | ---: | ---: | ---: | ---: |
| Dense-Only | 45.5 | 68.5 | 74.2 | 0 |
| BM25-Only | 16.9 | 30.1 | 34.5 | 0 |
| Hybrid-RRF | 32.5 | 63.5 | 71.8 | 0 |
| Always-Expand | 39.8 | 69.2 | 75.9 | 100 |
| Random-Gated-Expansion | 42.6 | 68.9 | 75.0 | 45.9 |
| SQE | 44.5 | 69.4 | 75.3 | 48.2 |
| Query2doc-Dense | 37.9 | 59.8 | 66.3 | 100 |
| Query2doc-BM25 | 20.2 | 34.3 | 40.0 | 100 |
| RM3-style BM25 | 7.8 | 18.3 | 22.4 | 100 |

SQE gains 0.9 Recall@5 points over dense retrieval (95% CI [+0.1, +1.7],
Holm-adjusted p = 0.092 across nine contrasts). The executed random gate is
0.5 points behind SQE at a similar budget (95% CI [−0.2, +1.1]). The
exploratory SMV replay gains 1.1 points over the expected random gate at
the same budget in all eight seeds. Its adjusted sign-test p-value is 0.055
across seven gate features.

## Intended use and limitations

Intended for reproducing and auditing the paper's retrieval results, and as a
benchmark for gating or query-expansion methods over agent-trace memory.

- Queries are LLM-generated from the target step and can leak its wording.
- Exactly one step is relevant per query; sibling steps from the same trajectory
  count as misses, so Recall@k may understate all methods.
- Stores across seeds share about 30% of their steps. The 4,000 targets contain
  3,577 distinct episode IDs and 3,527 distinct target texts.
- These are retrieval metrics only; downstream agent task success is not included.

See [`DATA_PROVENANCE.md`](DATA_PROVENANCE.md) and
[`NO_HALLUCINATED_DATA.md`](NO_HALLUCINATED_DATA.md) for where every number comes
from. Memory steps are derived from SWE-smith trajectories; please also follow the
upstream dataset's terms.

## Citation

```bibtex
@misc{diei2026sqe,
  title  = {When Does Query Expansion Help Agent Memory? A Multi-Seed Study of Selective Expansion and Gate Reliability},
  author = {Diei, Salomon},
  year   = {2026},
  note   = {Preprint},
  url    = {https://github.com/Salomondiei08/sqe-experiment}
}
```
