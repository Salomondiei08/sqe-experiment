"""Compute query-performance-prediction (QPP) features for every evaluation query.

For one seed, this embeds each query with the same bge-m3 index used by the
executed runs, retrieves the top-k dense and BM25 scores, and writes standard
post-retrieval predictors (top-1, margin, NQC, WIG, SMV, dense/BM25 agreement).
It also checks that the recomputed dense top-10 equals the archived Dense-Only
ranking, so the features describe the same retrieval the results came from.

Usage:
    python scripts/47_compute_qpp_features.py \
        --data_dir ~/sqe_runs/hf_dataset/data/memory_seed42 \
        --index_dir ~/sqe_runs/index/seed42 \
        --results_dir ~/sqe_runs/hf_dataset/results/results_500_memory_seed42 \
        --output ~/sqe_runs/qpp/seed42_features.jsonl
"""

import argparse
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from retrieval_engine import RetrievalEngine  # noqa: E402


def read_jsonl(path):
    with open(path) as f:
        return [json.loads(line) for line in f if line.strip()]


def predictors(scores, corpus_mean):
    """Standard post-retrieval predictors over a descending score list."""
    s = np.asarray(scores, dtype=np.float64)
    top = s[:10]
    return {
        "top1": float(s[0]),
        "margin": float(s[0] - s[1]),
        # NQC: spread of top-k scores, normalised by the corpus score level.
        "nqc": float(top.std() / max(abs(corpus_mean), 1e-9)),
        # WIG: mean top-k score above the corpus mean.
        "wig": float(top.mean() - corpus_mean),
        # SMV: score magnitude and variance.
        "smv": float(np.mean(top * np.abs(np.log(np.maximum(top, 1e-9) / max(top.mean(), 1e-9))))),
    }


assert abs(predictors([0.9, 0.5] + [0.4] * 8, 0.2)["margin"] - 0.4) < 1e-9


def main(args):
    data_dir = Path(args.data_dir).expanduser()
    memory = {ep["episode_id"]: ep for ep in read_jsonl(data_dir / "memory_store.jsonl")}
    pairs = read_jsonl(data_dir / "eval_pairs.jsonl")
    dense_rows = {
        r["query_id"]: r
        for r in read_jsonl(Path(args.results_dir).expanduser() / "dense_only_detailed.jsonl")
    }

    engine = RetrievalEngine(str(Path(args.index_dir).expanduser()), args.embedding_model, args.device)
    corpus_emb = np.load(Path(args.index_dir).expanduser() / "dense_embeddings.npy")
    rng = np.random.default_rng(0)
    sample = corpus_emb[rng.choice(len(corpus_emb), size=min(2000, len(corpus_emb)), replace=False)]

    queries = [p["query"] for p in pairs]
    q_emb = engine.embed(queries).astype(np.float32)
    corpus_means = (q_emb @ sample.T).mean(axis=1)
    scores, idx = engine.faiss_index.search(q_emb, args.top_k)

    mismatches = 0
    out_path = Path(args.output).expanduser()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w") as f:
        for i, pair in enumerate(pairs):
            dense_ids = [engine.id_map[j] for j in idx[i][:10]]
            archived = dense_rows[pair["query_id"]]["retrieved_ids"][:10]
            if dense_ids != archived:
                mismatches += 1
            bm25 = engine.bm25_search(pair["query"], top_k=10)
            bm25_ids = [doc_id for doc_id, _ in bm25]
            row = {
                "query_id": pair["query_id"],
                "target_episode_id": pair["target_episode_id"],
                "task_id": memory[pair["target_episode_id"]]["task_id"],
                **predictors(scores[i], float(corpus_means[i])),
                "bm25_top1": float(bm25[0][1]) if bm25 else 0.0,
                "agreement_at10": len(set(dense_ids) & set(bm25_ids)) / 10.0,
                "dense_matches_archived": dense_ids == archived,
            }
            f.write(json.dumps(row) + "\n")

    summary = {"n_queries": len(pairs), "dense_top10_mismatches": mismatches}
    print(json.dumps(summary))
    # A mismatching ranking means the features would describe a different index.
    if mismatches > args.max_mismatch_fraction * len(pairs):
        raise SystemExit(f"Recomputed dense rankings differ from archive for {mismatches} queries")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--data_dir", required=True)
    parser.add_argument("--index_dir", required=True)
    parser.add_argument("--results_dir", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--embedding_model", default="BAAI/bge-m3")
    parser.add_argument("--device", default="cuda")
    parser.add_argument("--top_k", type=int, default=100)
    parser.add_argument("--max_mismatch_fraction", type=float, default=0.02)
    main(parser.parse_args())
