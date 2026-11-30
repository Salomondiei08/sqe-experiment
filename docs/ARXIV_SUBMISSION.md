# SQE arXiv submission

Build the two-column preprint and its upload files from the experiment repository.

```bash
make arxiv
# Or write into a specific new or empty directory.
python3 scripts/46_prepare_arxiv_submission.py --output-dir /tmp/sqe-arxiv-review
```

The package contains `source/`, the compiled `SQE_preprint.pdf`, and
`sqe_arxiv.zip`. Upload the ZIP and select `main.tex` as the main file.
The ZIP contains the referenced figures and tables, local LaTeX styles,
and the bibliography. The compiled PDF is available separately for preview.

Before submitting, compare the generated preview with the local PDF and
review the abstract, author metadata, categories, and license. See
[arXiv’s TeX submission instructions](https://info.arxiv.org/help/submit_tex.html).
