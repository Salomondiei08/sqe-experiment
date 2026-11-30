# SQE status

## Current Focus

Preprint on selective query expansion for software-agent memory.

## Branch

`main`

## Done

- Completed Query2doc-Dense, Query2doc-BM25, and the corrected RM3-BM25
  run for seeds 42–49 on server9. The per-query rankings and generation
  metadata are in `~/sqe_runs/baselines_v2`.
- Recomputed nine Holm-adjusted contrasts on 4,000 matched queries each
  and incorporated the baseline results and exploratory SMV analysis
  into the two-column preprint.
- Stopped the four SQE vLLM instances on server9 and verified their
  GPU workers exited.

## Next Steps

The preprint is ready for local review. The human audit and downstream
Pass@1 evaluation remain open research questions.

## Blockers

The resampled stores overlap, which limits confirmatory inference.

## Last Verified

2026-11-30. Checked all 12,000 new rankings against the per-seed metrics
and query identities, reproduced the eight-seed gate analysis, and compiled
the preprint.
