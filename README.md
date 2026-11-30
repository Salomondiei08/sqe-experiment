<div align="center">

# When Does Query Expansion Help Agent Memory?

**A Multi-Seed Study of Selective Expansion and Gate Reliability**

[Salomon Diei](https://salomon.reinvent-labs.com) · School of Computer Science and Engineering, KOREATECH

[![Project page](https://img.shields.io/badge/Project-page-1b3c5c)](https://salomondiei08.github.io/sqe-experiment/)
[![Paper](https://img.shields.io/badge/Paper-PDF-2f5d88)](https://salomondiei08.github.io/sqe-experiment/assets/sqe-paper.pdf)
[![Dataset](https://img.shields.io/badge/%F0%9F%A4%97%20Dataset-sqe--experiment-ffcc4d)](https://huggingface.co/datasets/TheReinventGuy/sqe-experiment)
[![Talk](https://img.shields.io/badge/NAFSIK%202026-talk-5d6873)](https://salomondiei08.github.io/sqe-experiment/talk/)

</div>

SQE uses 55% fewer generation tokens than always-on expansion in the seed-42
cost rerun. Its fixed gate shows a small, uncertain gain over random selection
across eight resampled stores.

<p align="center"><img src="paper/preprint/figures/method_overview.png" width="860" alt="SQE retrieval flow"></p>

Long-horizon software agents store execution traces and later retrieve them with
natural-language questions, so the query and the memory are written in different
"languages". **Selective Query-Side Expansion (SQE)** expands a query with
hypothetical execution traces and paraphrases only when the top-1 dense retrieval
score is low, then fuses all rankings with Reciprocal Rank Fusion. The memory
store and both indices stay unchanged.

## Results

Eight resampled memory stores with rebuilt indices, 500 queries each
(4,000 queries over SWE-smith agent steps). Mean over seeds, %.

| Method | Recall@1 | Recall@5 | Recall@10 | Expanded |
| --- | ---: | ---: | ---: | ---: |
| Dense-Only | **45.5** | 68.5 | 74.2 | 0 |
| BM25-Only | 16.9 | 30.1 | 34.5 | 0 |
| Hybrid-RRF | 32.5 | 63.5 | 71.8 | 0 |
| Paraphrases-Only | 44.5 | 68.2 | 74.1 | 100 |
| HyDE-Traces-Only | 34.4 | 63.8 | 71.2 | 100 |
| Always-Expand | 39.8 | 69.2 | **75.9** | 100 |
| Random-Gated-Expansion | 42.6 | 68.9 | 75.0 | 45.9 |
| **SQE (ours)** | 44.5 | **69.4** | 75.3 | 48.2 |
| Query2doc-Dense | 37.9 | 59.8 | 66.3 | 100 |
| Query2doc-BM25 | 20.2 | 34.3 | 40.0 | 100 |
| RM3-style BM25 | 7.8 | 18.3 | 22.4 | 100 |

SQE gains 0.9 Recall@5 points over dense retrieval. The two-sided
95% interval is [+0.1, +1.7] points and the Holm-adjusted p-value is 0.092
across nine contrasts. Recall@1 falls from 45.5% to 44.5%. The fixed
gate gains 0.5 points over the executed random gate at a similar budget,
with a 95% interval of [−0.2, +1.1].

Query2doc improves BM25 by 4.1 points at Recall@5. The dense Query2doc
adaptation and RM3-style BM25 trail plain dense retrieval. In the
exploratory replay, SMV gains 1.1 points over expected random selection
at the same budget, with an adjusted sign-test p-value of 0.055 across
seven gate features.

The [project page](https://salomondiei08.github.io/sqe-experiment/) has the
threshold explorer, per-seed comparisons, and figures. The
[analysis](docs/audits/PREPRINT_REVIEW.md) covers uncertainty and the remaining
evidence gaps.

## Reproduce and verify

The retrieval results are computed from archived per-query rankings.

```bash
make help        # list targets
make verify      # recompute all metrics and check each table against its source
make readiness   # report which evidence is present and which is still missing
make paper       # rebuild and verify the paper package from existing evidence
```

Equivalent scripts:

```bash
python scripts/07_verify_experiment.py
python scripts/09_make_multiseed_report.py
python scripts/14_submission_readiness_check.py
python paper/preprint/make_figures.py   # regenerate figures from the released JSON
```

The full pipeline (dataset preparation, index building, baselines, SQE, evaluation)
is `scripts/01_prepare_dataset.py` through `scripts/06_make_paper_artifacts.py`.
Memory stores and per-query rows are on the
[Hugging Face dataset](https://huggingface.co/datasets/TheReinventGuy/sqe-experiment).
See [the results guide](results/README.md) for the eight-seed expansion
baseline and query-performance predictor analyses.

## Repository map

| Path | Contents |
| --- | --- |
| [`paper/`](paper/) | Single-column paper (`main.tex`), two-column preprint (`preprint/`), tables, figures, references |
| [`results/`](results/) | Per-seed summaries (seeds 42–49), multi-seed report, paired tests, gate calibration, token measurements |
| [`scripts/`](scripts/) | Numbered pipeline: preparation, retrieval, evaluation, verification, diagnostics |
| [`site/`](site/) | Source of the project page (static, no dependencies; deployed with GitHub Pages) |
| [`presentation/`](presentation/) | NAFSIK 2026 slides and speaker notes |
| [`human_audit/`](human_audit/) | 100-query audit packet and labeling protocol (labels not yet collected) |
| [`pass1_evoagentbench_configs/`](pass1_evoagentbench_configs/) | Prepared configs for future downstream Pass@1 runs (not yet executed) |
| [`docs/`](docs/) | Audits, manifests, and release notes |

## Limitations

- Evaluation queries are written by an LLM that sees the target trace; a
  human-audit packet is prepared but unlabeled.
- Only the exact source step counts as relevant, so Recall@k may understate all methods.
- Retrieval metrics only: downstream agent Pass@1 is not measured.
- Seeds share about 30% of their memories. Holm correction addresses the
  nine contrasts. Dependence across the stores still limits inference.
- One embedder (bge-m3), one generator (Qwen3.6-35B-A3B), one trace source, one memory size.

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

An earlier version of this work was presented at
[NAFSIK 2026](https://sites.google.com/view/nafsik?pli=1&authuser=0).

## Contact

Questions and collaboration: [salomon@koreatech.ac.kr](mailto:salomon@koreatech.ac.kr)
