"""Run the standard query-expansion baselines reviewers asked for.

Methods, all against the same per-seed index used by the executed runs:
  Query2doc-Dense  embed "query + pseudo-document" (Wang et al., 2023)
  Query2doc-BM25   BM25 with the query repeated 5 times plus the pseudo-document
  RM3-BM25         BM25 pseudo-relevance feedback: top-10 docs, 10 expansion
                   terms, original-query weight 0.5 (Lavrenko & Croft style)

Query2doc generates one pseudo-document per query with the same LLM and
sampling settings as SQE's hypothetical trace generation. The prompt uses
four (query, memory step) examples from another seed, excluding the current
query's source task. Resampled memory stores can share tasks. Per-query LLM
token usage and example IDs are logged for auditing.

Usage:
    python scripts/49_run_expansion_baselines.py --seed 42 \
        --data_dir ~/sqe_runs/hf_dataset/data/memory_seed42 \
        --index_dir ~/sqe_runs/index/seed42 \
        --output_dir ~/sqe_runs/baselines/seed42 \
        --llm_base_urls http://127.0.0.1:8000/v1,http://127.0.0.1:8001/v1
"""

import argparse
import json
import sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from openai import OpenAI

sys.path.insert(0, str(Path(__file__).resolve().parent))
from retrieval_engine import RetrievalEngine  # noqa: E402

N_SHOTS = 4
SHOT_CHARS = 600


def read_jsonl(path):
    with open(path) as f:
        return [json.loads(line) for line in f if line.strip()]


def load_shot_pool(shot_dir, size=40):
    """Candidate (query, memory step, task) examples from another seed."""
    task_of = {ep["episode_id"]: ep["task_id"] for ep in read_jsonl(shot_dir / "memory_store.jsonl")}
    pool = read_jsonl(shot_dir / "eval_pairs.jsonl")[:size]
    return [{**p, "task_id": task_of[p["target_episode_id"]]} for p in pool]


def few_shot_prefix(pool, query_task):
    """Query2doc-style k-shot prompt whose examples never share the query's source task."""
    shots = [p for p in pool if p["task_id"] != query_task][:N_SHOTS]
    assert len(shots) == N_SHOTS, "not enough task-disjoint shots"
    blocks = [f"Query: {s['query']}\nPassage: {s['target_text'][:SHOT_CHARS]}" for s in shots]
    return "Write a passage that answers the given query.\n\n" + "\n\n".join(blocks), [s["query_id"] for s in shots]


def strip_reasoning(text):
    """Drop a leaked <think> block; the passage is what follows it."""
    if "</think>" in text:
        text = text.split("</think>", 1)[1]
    return text.replace("<think>", "").strip()


assert strip_reasoning("<think>plan</think>\n[THOUGHT] x") == "[THOUGHT] x"


STOPWORDS = set(
    "a an the and or but if then else of to in on at by for with from as is are was were be been "
    "being it its this that these those i me my we our you your he she they them their what which "
    "who whom when where why how did do does done not no so than too very can will just let's let "
    "there here into out up down over about after before again all any each few more most other "
    "some such only own same should now".split()
)


def expansion_vocab(corpus, max_df=0.1):
    """Terms usable for feedback: alphanumeric, not stopwords, in at most max_df of documents."""
    df = Counter(t for doc in corpus for t in set(doc))
    limit = max_df * len(corpus)
    return {t for t, n in df.items() if n <= limit and t not in STOPWORDS and any(c.isalnum() for c in t)}


def rm3_query(engine, query, fb_docs=10, fb_terms=10, orig_weight=0.5):
    """Return a weighted term bag for one RM3 expansion of `query`."""
    tokens = query.lower().split()
    scores = engine.bm25.get_scores(tokens)
    top = np.argsort(scores)[::-1][:fb_docs]
    # Document weights proportional to BM25 score, as in Anserini's BM25+RM3.
    weights = np.maximum(scores[top], 0.0)
    weights = weights / weights.sum() if weights.sum() > 0 else np.full(len(top), 1.0 / len(top))
    expansion = Counter()
    for w, idx in zip(weights, top):
        doc = engine.bm25_corpus[idx]
        for term, tf in Counter(doc).items():
            if term in engine.rm3_vocab:
                expansion[term] += w * tf / len(doc)
    for term in set(tokens):
        expansion.pop(term, None)
    terms = dict(expansion.most_common(fb_terms))
    total = sum(terms.values()) or 1.0
    bag = Counter({t: orig_weight / len(tokens) for t in tokens})
    for t, v in terms.items():
        bag[t] += (1 - orig_weight) * v / total
    return bag


def weighted_bm25(engine, bag, top_k):
    scores = np.zeros(len(engine.id_map))
    for term, weight in bag.items():
        scores += weight * engine.bm25.get_scores([term])
    top = np.argsort(scores)[::-1][:top_k]
    return [engine.id_map[i] for i in top]


def main(args):
    data_dir = Path(args.data_dir).expanduser()
    out_dir = Path(args.output_dir).expanduser()
    out_dir.mkdir(parents=True, exist_ok=True)
    pairs = read_jsonl(data_dir / "eval_pairs.jsonl")
    engine = RetrievalEngine(str(Path(args.index_dir).expanduser()), args.embedding_model, args.device)
    import pickle
    with open(Path(args.index_dir).expanduser() / "bm25.pkl", "rb") as f:
        engine.bm25_corpus = pickle.load(f)["tokenized_corpus"]
    engine.rm3_vocab = expansion_vocab(engine.bm25_corpus)

    if args.only_rm3:
        # RM3 needs no LLM: rewrite only its rows and its summary entry.
        rows = []
        for pair in pairs:
            ids = weighted_bm25(engine, rm3_query(engine, pair["query"]), top_k=10)
            r = {"query_id": pair["query_id"], "query": pair["query"], "target_id": pair["target_episode_id"],
                 "retrieved_ids": ids, "meta": {"llm_calls": 0}}
            for k in (1, 5, 10):
                r[f"hit@{k}"] = r["target_id"] in ids[:k]
            rows.append(r)
        with open(out_dir / "rm3_bm25_detailed.jsonl", "w") as f:
            f.writelines(json.dumps(r) + "\n" for r in rows)
        summary_path = out_dir / "expansion_baselines_summary.json"
        summary = json.loads(summary_path.read_text())
        summary["methods"]["rm3_bm25"] = {
            **{f"recall@{k}": sum(r[f"hit@{k}"] for r in rows) / len(rows) for k in (1, 5, 10)},
            "mean_llm_tokens": 0.0,
        }
        summary_path.write_text(json.dumps(summary, indent=2))
        print(json.dumps(summary["methods"]["rm3_bm25"]))
        return

    clients = [OpenAI(base_url=u, api_key="EMPTY") for u in args.llm_base_urls.split(",")]
    task_of = {ep["episode_id"]: ep["task_id"] for ep in read_jsonl(data_dir / "memory_store.jsonl")}
    shot_pool = load_shot_pool(Path(args.shot_data_dir).expanduser())
    shot_ids = {}

    def generate(i_pair):
        i, pair = i_pair
        prefix, shot_ids[pair["query_id"]] = few_shot_prefix(shot_pool, task_of[pair["target_episode_id"]])
        resp = clients[i % len(clients)].chat.completions.create(
            model=args.llm_model,
            messages=[{"role": "user", "content": f"{prefix}\n\nQuery: {pair['query']}\nPassage:"}],
            max_tokens=256,
            temperature=0.8,
            seed=args.seed * 100000 + i,
            extra_body={"chat_template_kwargs": {"enable_thinking": False}},
        )
        usage = resp.usage
        if usage is None:
            raise RuntimeError(f"no token usage returned for {pair['query_id']}")
        return strip_reasoning(resp.choices[0].message.content), {
            "prompt_tokens": usage.prompt_tokens,
            "completion_tokens": usage.completion_tokens,
        }

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        generated = list(pool.map(generate, enumerate(pairs)))

    rows = {"query2doc_dense": [], "query2doc_bm25": [], "rm3_bm25": []}
    for pair, (doc, usage) in zip(pairs, generated):
        q = pair["query"]
        base = {"query_id": pair["query_id"], "query": q, "target_id": pair["target_episode_id"]}
        dense_ids = [d for d, _ in engine.dense_search(f"{q} {doc}", top_k=10)]
        bm25_ids = [d for d, _ in engine.bm25_search(" ".join([q] * 5 + [doc]), top_k=10)]
        rm3_ids = weighted_bm25(engine, rm3_query(engine, q), top_k=10)
        meta = {"pseudo_document": doc, "llm_calls": 1, "shot_query_ids": shot_ids[pair["query_id"]], **usage}
        rows["query2doc_dense"].append({**base, "retrieved_ids": dense_ids, "meta": meta})
        rows["query2doc_bm25"].append({**base, "retrieved_ids": bm25_ids, "meta": meta})
        rows["rm3_bm25"].append({**base, "retrieved_ids": rm3_ids, "meta": {"llm_calls": 0}})

    summary = {"seed": args.seed, "n_queries": len(pairs), "llm_model": args.llm_model,
               "query2doc_shot_source": str(args.shot_data_dir),
               "methods": {}}
    for name, method_rows in rows.items():
        with open(out_dir / f"{name}_detailed.jsonl", "w") as f:
            for r in method_rows:
                for k in (1, 5, 10):
                    r[f"hit@{k}"] = r["target_id"] in r["retrieved_ids"][:k]
                f.write(json.dumps(r) + "\n")
        n = len(method_rows)
        summary["methods"][name] = {
            f"recall@{k}": sum(r[f"hit@{k}"] for r in method_rows) / n for k in (1, 5, 10)
        }
        summary["methods"][name]["mean_llm_tokens"] = float(np.mean(
            [r["meta"].get("prompt_tokens", 0) + r["meta"].get("completion_tokens", 0) for r in method_rows]
        ))
    (out_dir / "expansion_baselines_summary.json").write_text(json.dumps(summary, indent=2))
    print(json.dumps(summary, indent=1))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--seed", type=int, required=True)
    parser.add_argument("--data_dir", required=True)
    parser.add_argument("--index_dir", required=True)
    parser.add_argument("--output_dir", required=True)
    parser.add_argument("--embedding_model", default="BAAI/bge-m3")
    parser.add_argument("--device", default="cuda")
    parser.add_argument("--llm_base_urls", default="http://127.0.0.1:8000/v1")
    parser.add_argument("--llm_model", default="Qwen3.6-35B-A3B")
    parser.add_argument("--workers", type=int, default=32)
    parser.add_argument("--only_rm3", action="store_true", help="recompute RM3 rows only (no LLM)")
    parser.add_argument("--shot_data_dir", required=True, help="another seed's data dir for few-shot examples")
    main(parser.parse_args())
