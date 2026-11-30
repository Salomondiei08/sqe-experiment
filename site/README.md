# SQE interactive research page

The dependency-free site presents the SQE preprint, the talk, a seed 42
threshold replay, and the multi-seed results explorer. The explorer reads
committed exports from `data/`.

Refresh numerical exports and the Paper download after updating the research
artifacts:

```bash
python3 scripts/50_export_site_chart_data.py
cp paper/preprint/main_preprint.pdf site/assets/sqe-paper.pdf
```

## Local preview

From the repository root:

```bash
python3 -m http.server 4173 --directory site
```

Open <http://localhost:4173> in a browser. A local HTTP server is required
because browsers block `fetch()` from `file://` pages.

The page is designed to be deployable through GitHub Pages. It uses the
repository's GitHub and Hugging Face URLs for external artifact links.
