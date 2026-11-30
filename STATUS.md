# SQE status

## Current Focus

Preprint on selective query expansion for software-agent memory.

## Branch

`main`

## Done

- Published the additional baseline rankings, nine-comparison analysis, and
  QPP features to the Hugging Face dataset at commit `551e5cb`. Verified
  that all 44 changed files match the prepared release.

- Published the refreshed site through GitHub Pages from commit `87ecc74`.
  Run `46339209341` succeeded. The live homepage, scripts, styles, slides,
  data exports, and PDF matched the local release by SHA-256.

- Refreshed the project homepage with a threshold replay, all 11 retrieval
  methods, nine paired contrasts, and the updated paper. Aligned the method
  captions with the seven lists recorded in archived retrieval runs.

- Audited the retrieval results and source-task sensitivity in
  `docs/audits/PREPRINT_REVIEW.md`. Updated the current slide deck and
  rebuilt the arXiv package from the two-column preprint.

- Completed Query2doc-Dense, Query2doc-BM25, and the corrected RM3-BM25
  run for seeds 42–49 on server9. The per-query rankings and generation
  metadata are in `~/sqe_runs/baselines_v2`.
- Recomputed nine Holm-adjusted contrasts on 4,000 matched queries each
  and incorporated the baseline results and exploratory SMV analysis
  into the two-column preprint.
- Stopped the four SQE vLLM instances on server9 and verified their
  GPU workers exited.

## Next Steps

The human audit and downstream Pass@1 evaluation remain open research questions.

## Blockers

Human relevance labels and verified downstream agent results remain open.

## Last Verified

2026-11-30. Checked all 12,000 new rankings against the per-seed metrics
and query identities, reproduced the gate analysis, compiled the preprint and
the upload ZIP, and checked the active deck at desktop and mobile widths.
The homepage passed Chrome checks at 320, 390, 480, and 1440 pixels in both
themes. Keyboard slider controls, mobile navigation, result filters, and
the paper download were verified.
