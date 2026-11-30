"""Create a self-contained arXiv upload package for the two-column preprint."""

from __future__ import annotations

import argparse
import re
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path


PAPER = Path(__file__).resolve().parents[1] / "paper"
PREPRINT = PAPER / "preprint"


def referenced_assets(tex: str, command: str) -> list[str]:
    """Return the unique literal paths used by a one-argument LaTeX command."""
    pattern = rf"\\{command}(?:\[[^\]]*\])?\{{([^}}]+)\}}"
    return sorted(set(re.findall(pattern, tex)))


def stage_source(source: Path) -> None:
    """Copy the preprint and its assets into a single portable source tree."""
    tex = (PREPRINT / "main_preprint.tex").read_text()
    tables = referenced_assets(tex, "tbl")
    figures = referenced_assets(tex, "includegraphics")
    for dirname in ("tables", "figures"):
        (source / dirname).mkdir(parents=True)
    for name in tables:
        shutil.copy2(PAPER / "tables" / f"{name}.tex", source / "tables")
    for name in figures:
        shutil.copy2(PREPRINT / "figures" / name, source / "figures")
    for name in ("sqe-preprint.sty", "sqe-preprint.bst", "algorithm.sty",
                 "algorithmic.sty", "fancyhdr.sty"):
        shutil.copy2(PREPRINT / name, source)
    shutil.copy2(PAPER / "references.bib", source)
    tex = tex.replace("../tables/", "tables/").replace(r"\bibliography{../references}", r"\bibliography{references}")
    (source / "main.tex").write_text(tex)


def main() -> None:
    """Stage the source, compile an isolated copy, and create the upload ZIP."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, help="New or empty package directory")
    parser.add_argument("--skip-compile", action="store_true")
    args = parser.parse_args()

    output = args.output_dir or Path(tempfile.mkdtemp(prefix="sqe-arxiv-"))
    output = output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    if any(output.iterdir()):
        parser.error(f"Package directory must be empty: {output}")

    source = output / "source"
    stage_source(source)
    if not args.skip_compile:
        # Keeping compiler output outside source prevents logs and the paper PDF
        # from entering the upload archive. PDF files in figures/ are inputs.
        with tempfile.TemporaryDirectory(prefix="sqe-tex-") as temp:
            build = Path(temp)
            shutil.copytree(source, build, dirs_exist_ok=True)
            subprocess.run(
                ["latexmk", "-pdf", "-interaction=nonstopmode", "-halt-on-error", "main.tex"],
                cwd=build,
                check=True,
            )
            shutil.copy2(build / "main.bbl", source)
            shutil.copy2(build / "main.pdf", output / "SQE_preprint.pdf")

    archive = output / "sqe_arxiv.zip"
    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED) as bundle:
        for path in sorted(source.rglob("*")):
            if path.is_file():
                bundle.write(path, path.relative_to(source))

    print(f"arXiv source directory: {source}")
    print(f"arXiv upload archive: {archive}")


if __name__ == "__main__":
    main()
