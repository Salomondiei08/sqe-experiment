# SQE preprint analysis

Reviewed November 30, 2026. The analysis starts from the archived rankings
underlying commit `1652170` and the eight-seed expansion baseline rerun.

## Assessment

The strongest contribution is a controlled diagnostic study of query expansion
for software-agent memory. SQE reduces generation relative to Always-Expand,
and the experiment quantifies how rarely that expansion changes a hit. Plain
dense retrieval remains a strong operating point. The evidence supports a
measured cost claim for this setup and a small Recall@5 gain. It leaves open
whether gating reliably improves retrieval on new tasks or improves an agent’s
ability to solve them.

## Retrieval across eight stores

Each row is a mean across eight 500-query stores. Recall counts retrieval of
the exact source episode among the first $k$ results.

| Method | Recall@1 | Recall@5 | Recall@10 |
| --- | ---: | ---: | ---: |
| Dense-Only | 45.5% | 68.5% | 74.2% |
| BM25-Only | 16.9% | 30.1% | 34.5% |
| Hybrid-RRF | 32.5% | 63.5% | 71.8% |
| Paraphrases-Only | 44.5% | 68.2% | 74.1% |
| HyDE-Traces-Only | 34.4% | 63.8% | 71.2% |
| Always-Expand | 39.8% | 69.2% | 75.9% |
| Random-Gated-Expansion | 42.6% | 68.9% | 75.0% |
| SQE | 44.5% | 69.4% | 75.3% |
| Query2doc-Dense | 37.9% | 59.8% | 66.3% |
| Query2doc-BM25 | 20.2% | 34.3% | 40.0% |
| RM3-style BM25 | 7.8% | 18.3% | 22.4% |

The largest practical trade-off is between ranking depth and cost. SQE
recovers 140 exact targets that dense missed at five and loses 105 it found.
That is 35 net hits over 4,000 rows. At one, dense retrieves 38 more targets.
Always-Expand retrieves 22 more than SQE at ten, where SQE and dense differ
by 46 hits. A top-one memory budget favors dense in this benchmark. A
larger budget requires measuring whether the agent benefits from the extra hits.

SQE’s Recall@5 difference against dense ranges from −0.4 to +2.2 points
across the eight seeds. Six differences are positive, one is zero, and one is
negative. The original seed 42 had a 0.4-point loss against dense and a
1.4-point gain against Always-Expand. The single-seed appendix and the
multi-seed result therefore answer different empirical questions.

### Sensitivity to related query rows

The 4,000 rows contain 3,577 episode IDs, 3,527 distinct target texts, and 645
source tasks. Repeated targets, related steps, and shared indices all weaken
independence. The intervals below show how the uncertainty changes under
different resampling units. They use the same Recall@5 comparisons, so
differences in intervals reflect the resampling unit.

| Contrast | Δ points | Query-row 95% CI | By episode ID | By source task | By seed |
| --- | ---: | ---: | ---: | ---: | ---: |
| SQE vs dense | +0.88 | [+0.10, +1.65] | [+0.10, +1.65] | [+0.12, +1.62] | [+0.33, +1.43] |
| SQE vs executed random gate | +0.48 | [−0.18, +1.15] | [−0.20, +1.13] | [−0.15, +1.10] | [+0.05, +0.98] |
| SQE vs Always-Expand | +0.15 | [−0.43, +0.73] | [−0.43, +0.73] | [−0.44, +0.73] | [−0.70, +0.93] |

The new intervals are unadjusted percentiles from 20,000 bootstrap draws
with RNG seed 42. Each draw samples whole clusters with replacement, then
divides the summed paired hit difference by the summed query count. The
query-row intervals come from the existing 5,000-draw report. Each cluster
analysis captures one source of dependence. The eight stores share a source
pool, so the narrower seed intervals cannot establish generalization to
independent evaluations. The published Holm-adjusted values across nine
contrasts are 0.092 against dense and 0.340 against the executed random gate.
[Paired results](../../results/multiseed/multiseed_paired_tests.json)

### What the standard baselines establish

- **Query2doc-BM25** gains 4.13 points over BM25, with 259 wins and 94
  losses. It improves in all eight stores, with a descriptive source-task
  interval of [+3.18, +5.10]. The dense variant drops 8.68 points against
  dense and loses in all eight stores. The comparison uses a shared
  pseudo-document, but the sparse variant repeats the query five times while
  the dense variant embeds one query followed by the pseudo-document. The
  dense result applies to this zero-shot adaptation and its encoder. Query2doc
  prompted from another seed and excluded each evaluation query’s source task.
  Audit of the recorded shot IDs found at least one example task in the
  evaluated store for every prompt, so fully disjoint examples remain untested.
  [Query2doc paper](https://aclanthology.org/2023.emnlp-main.585/)
- **RM3-style BM25** drops 11.85 points against BM25 and loses in all eight
  stores. This local implementation derives feedback terms from the initial
  BM25 results and uses fixed parameters, whitespace tokenization, and
  weighted BM25 scoring. The result tests that implementation. A tuned or
  standard toolkit implementation could give a different result.
  [RM3 reference](https://trec.nist.gov/pubs/trec13/papers/umass.novelty.hard.pdf)
- **Hybrid and probe ablations.** Equal RRF between dense and BM25 loses
  4.98 points against dense. Hypothetical traces alone lose 4.75 points.
  Paraphrases alone are close to dense at five. These results identify the
  weak configurations in this corpus. They leave the effects of sparse
  indexing, fusion weights, and trace-generation quality unresolved.

## Gating and oracle headroom

The fixed gate selects 1,929 of 4,000 queries (48.2%). The executed random
control selects 1,836 (45.9%). The analysis can isolate selection on the
same rankings by replaying the archived dense and always-expand outcomes.
This reproduces the fixed gate’s Recall@5 hit indicator for every row.
Across all rows, expansion has 205 helpful cases, 176 harmful cases, and
3,619 ties. The fixed gate selects 140 helpful and 105 harmful cases, so
roughly 7.3% of selected queries gain a hit and 5.4% lose one. On seed 42,
selected queries were already harder before expansion. Dense scored 62.6%
at five on that group, and always-expand scored 61.7%.

A second random control draws exactly the observed SQE count per seed.
The expected recall under uniform selection is 68.8486%, giving the fixed
gate a +0.526-point advantage on these archived outcomes. Combining the
eight seed-specific hypergeometric distributions gives a two-sided
conditional random-assignment tail of 0.031. This sensitivity check holds
the benchmark and both outcome rankings fixed. It measures whether the
fixed assignment beat uniform selection in this replay. Its conditioning
and exploratory status limit what it establishes about future data.

The published oracle uses the held-out 250 rows from each store. It raises
Recall@5 from 68.2% to 73.5% by expanding only the 5.3% of queries that
benefit. Expansion hurts 4.2%. The oracle is an upper bound for choosing
between the two archived rankings. It leaves headroom for alternative
generators, retrieval backends and fusion policies unmeasured. The seed-42
threshold sweep varies by 2.2 points from zero to full expansion. The
leave-one-seed-out top-1 threshold adds 0.6 points over dense at 36.9%
expansion, with a query-row interval from −0.1 to +1.3. BM25-agreement
variants add roughly 1 point on the half-store splits, with unstable
expansion rates of 0% to 96.4% across seeds.
[Gate analyses](../../results/gate_calibration/)

### Exploratory query-performance prediction

The later replay tunes each threshold and direction on other seeds after
removing rows whose source task occurs in the held-out queries. Its exact
random baseline matches each feature’s own per-seed expansion rate.

| Feature | Expansion | Δ Recall@5 vs matched random | Positive seeds |
| --- | ---: | ---: | ---: |
| Top-1 dense score | 50.4% | +0.50 | 7/8 |
| Dense score margin | 58.0% | +0.55 | 6/8 |
| NQC | 33.5% | +1.12 | 7/8 |
| WIG | 60.8% | +0.58 | 6/8 |
| SMV | 32.7% | +1.12 | 8/8 |
| Top-1 BM25 score | 75.2% | +0.12 | 6/8 |
| Dense/BM25 agreement at ten | 72.8% | +0.43 | 6/8 |

SMV and NQC tie at +1.28 points versus dense in this replay. SMV is the
more consistent across the eight seeds. Its two-sided sign test yields
0.0078 nominal and 0.0547 after Bonferroni adjustment across the seven
features. Excluding 39 rows whose recomputed dense top ten differs from
the archived ranking leaves +1.08 points and 8/8 signs positive. The
comparison reuses archived outcomes, and each feature chooses a different
budget, so a live or replayed head-to-head at one shared budget would
answer a different question. Prior work already used result-list
statistics to predict retrieval quality and to decide when to expand.
[SQE gate report](../../results/gate_calibration/task_disjoint_gate_study.json),
[selective expansion prior work](https://doi.org/10.1145/1031171.1031220),
[SMV prior work](https://doi.org/10.1145/2661829.2661906)

## Cost and evidence limits

The seed-42 token rerun measures about 405 tokens and 2.77 seconds per
query for SQE versus 899 tokens and 5.37 seconds for Always-Expand.
Random gating uses about 424 tokens and 2.40 seconds in that rerun.
Paraphrases alone use about 132 tokens at 1.02 seconds. Plain dense uses
zero generation tokens. The eight-seed recall chart pairs recall from
the main experiments with costs from the rerun. The archived cost summaries
report Recall@1 and Recall@10, so the chart supports a cross-run trade-off
and the measured token comparison. It cannot verify equal Recall@5 within
the token rerun. Query2doc averages 915 provider-reported tokens per query
over eight seeds, including its four-example prompt, with a separate
generation protocol.
[Cost summary](../../paper/tables/measured_token_cost.tex)

The two most consequential gaps concern what the benchmark measures.
The query writer sees its exact target, and identical or very similar text
can appear under different episode IDs. A valid memory retrieved from a
neighboring step still scores as a miss. This can favor lexical or exact-target
cues and makes it difficult to infer how much usable context the agent receives.
The prepared human review has 100 sampled queries with two blank reviewer
packets. The Pass@1 materials define an evaluation procedure. The repo lacks
completed, verified downstream outcomes for these retrieval policies.

The paper also uses one trace source, embedder, generator, and store size.
The dataset revision and generation seeds for the original runs are unavailable.
The released sample and archived rankings make the retrieval comparisons
auditable. Running the original verifier requires a hydrated release and
rebuilt indices. The new detailed baseline rows remain archived on server9,
with summaries checked into this repository.
[Results guide](../../results/README.md),
[human review](../../human_audit/reviewer_packets/assignment_manifest.json),
[Pass@1 runbook](../../pass1_evoagentbench_configs/RUNBOOK.md)

## Research priorities

1. **Validate the measurement.** Start with the human review and a set of
   queries authored from the task state without exposing the gold trace.
   Label useful sibling steps alongside exact targets. Measure how these
   choices change the dense–SQE comparison.
2. **Confirm a gated effect at a shared budget.** Hold out source tasks or
   repositories before tuning. Compare dense, a fixed top-1 gate, SMV and
   exact-budget random selection using the same Dense-Only and expansion
   outcomes. Pre-register a primary contrast and use clustered inference.
3. **Measure agent outcomes.** Give agents the same token or context budget
   and test whether retrieval improves Pass@1, cost per solved task and
   latency. One additional Recall@5 point has value only if the extra
   context helps the agent.
4. **Diagnose failures before scaling generation.** Check why hybrid RRF
   and the RM3 implementation lose to their anchors. A conventional RM3
   implementation and a lightweight reranker would separate weak feedback
   from tokenization, weighting and fusion effects.

For a short paper, lead with the controlled diagnosis and cost trade-off.
The updated preprint addresses the earlier positioning gaps with a documented
Query2doc adaptation, RM3-style feedback and task-filtered QPP replay.
Those additions make the negative result more informative. Stronger claims
about better agent memory depend on independent queries, relevance judgments
that reflect usable context, and downstream outcomes.
