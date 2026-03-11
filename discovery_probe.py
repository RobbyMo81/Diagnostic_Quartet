#!/usr/bin/env python3
"""
Diagnostic Quartet discovery probe.

Purpose:
- Inspect a repository before generating ABD.md, Architecture.md,
  Script_Relations.md, and Engineering_Standards.md.
- Emit structured JSON evidence for documentation drafting.

Usage:
    python discovery_probe.py /path/to/repo
    python discovery_probe.py /path/to/repo --max-files 5000 --output discovery_report.json
"""

from __future__ import annotations

import argparse
import json
import os
from collections import Counter, defaultdict
from pathlib import Path
from typing import Dict, Iterable, List

SKIP_DIRS = {
    ".git",
    "node_modules",
    "dist",
    "build",
    ".next",
    ".nuxt",
    "coverage",
    ".venv",
    "venv",
    "target",
    "out",
    "bin",
    "obj",
    ".idea",
    ".vscode",
    "__pycache__",
    ".pytest_cache",
    ".mypy_cache",
}

MANIFEST_FILES = {
    "package.json",
    "pnpm-lock.yaml",
    "package-lock.json",
    "yarn.lock",
    "requirements.txt",
    "pyproject.toml",
    "Pipfile",
    "Cargo.toml",
    "go.mod",
    "pom.xml",
    "build.gradle",
    "tsconfig.json",
    "docker-compose.yml",
    "docker-compose.yaml",
    "Dockerfile",
    ".eslintrc",
    ".eslintrc.json",
    ".prettierrc",
    ".editorconfig",
    ".gitignore",
    ".github",
}

ENTRYPOINT_NAMES = {
    "main.py",
    "app.py",
    "server.py",
    "index.ts",
    "index.js",
    "main.ts",
    "main.js",
    "server.ts",
    "server.js",
    "cli.ts",
    "cli.js",
    "cli.py",
    "manage.py",
    "electron.js",
    "electron.ts",
}

SECRET_HINTS = [
    ".env",
    ".env.local",
    ".env.development",
    ".env.production",
    "secrets",
    "credentials",
    "config",
]

MODEL_KEYWORDS = [
    "openai",
    "anthropic",
    "ollama",
    "llama",
    "gemini",
    "mistral",
    "groq",
    "vllm",
    "huggingface",
    "transformers",
    "embed",
    "embedding",
    "vector",
    "prompt",
    "completion",
]

TEST_MARKERS = ["test", "tests", "spec", "__tests__", "pytest"]
CI_MARKERS = [".github/workflows", ".gitlab-ci.yml", "azure-pipelines.yml", "Jenkinsfile"]
DB_MARKERS = ["sqlite", "postgres", "mysql", "mongodb", "redis", "vector", "chroma", "faiss"]

EXT_LANGUAGE_MAP = {
    ".py": "Python",
    ".ts": "TypeScript",
    ".tsx": "TypeScript/React",
    ".js": "JavaScript",
    ".jsx": "JavaScript/React",
    ".rs": "Rust",
    ".go": "Go",
    ".java": "Java",
    ".kt": "Kotlin",
    ".cs": "C#",
    ".cpp": "C++",
    ".c": "C",
    ".h": "C/C++ Header",
    ".php": "PHP",
    ".rb": "Ruby",
    ".swift": "Swift",
    ".sh": "Shell",
    ".ps1": "PowerShell",
    ".sql": "SQL",
    ".yaml": "YAML",
    ".yml": "YAML",
    ".json": "JSON",
    ".toml": "TOML",
    ".md": "Markdown",
}


def should_skip_dir(dirname: str) -> bool:
    return dirname in SKIP_DIRS


def iter_files(root: Path, max_files: int) -> Iterable[Path]:
    count = 0
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if not should_skip_dir(d)]
        for filename in filenames:
            path = Path(dirpath) / filename
            yield path
            count += 1
            if count >= max_files:
                return


def detect_languages(files: List[Path]) -> Dict[str, int]:
    counter: Counter[str] = Counter()
    for path in files:
        lang = EXT_LANGUAGE_MAP.get(path.suffix.lower())
        if lang:
            counter[lang] += 1
    return dict(counter.most_common())


def relative(path: Path, root: Path) -> str:
    try:
        return str(path.relative_to(root))
    except ValueError:
        return str(path)


def find_manifests(files: List[Path], root: Path) -> List[str]:
    results = []
    for path in files:
        if path.name in MANIFEST_FILES or any(marker in relative(path, root) for marker in CI_MARKERS):
            results.append(relative(path, root))
    return sorted(set(results))


def find_entrypoints(files: List[Path], root: Path) -> List[str]:
    candidates = []
    for path in files:
        rel = relative(path, root)
        if path.name in ENTRYPOINT_NAMES:
            candidates.append(rel)
        elif rel.count(os.sep) <= 2 and path.stem.lower() in {"main", "index", "app", "server", "cli"}:
            candidates.append(rel)
    return sorted(set(candidates))[:100]


def find_test_surfaces(files: List[Path], root: Path) -> List[str]:
    results = []
    for path in files:
        rel = relative(path, root).lower()
        if any(marker in rel for marker in TEST_MARKERS):
            results.append(relative(path, root))
    return sorted(set(results))[:200]


def find_secret_surfaces(files: List[Path], root: Path) -> List[str]:
    results = []
    for path in files:
        rel = relative(path, root).lower()
        name = path.name.lower()
        if any(hint in name for hint in SECRET_HINTS) or any(hint in rel for hint in SECRET_HINTS):
            results.append(relative(path, root))
    return sorted(set(results))[:200]


def grep_keywords(files: List[Path], root: Path, keywords: List[str], limit: int = 200) -> Dict[str, List[str]]:
    hits: Dict[str, List[str]] = defaultdict(list)
    for path in files:
        if len(sum(hits.values(), [])) >= limit:
            break
        if path.suffix.lower() not in {".py", ".ts", ".tsx", ".js", ".jsx", ".rs", ".go", ".java", ".kt", ".cs", ".json", ".toml", ".yaml", ".yml", ".md", ".sql", ".sh", ".ps1"}:
            continue
        try:
            text = path.read_text(encoding="utf-8", errors="ignore")
        except Exception:
            continue
        lower = text.lower()
        for kw in keywords:
            if kw in lower:
                hits[kw].append(relative(path, root))
    return {k: sorted(set(v))[:50] for k, v in hits.items()}


def summarize_directories(files: List[Path], root: Path) -> Dict[str, int]:
    counter: Counter[str] = Counter()
    for path in files:
        rel = Path(relative(path, root))
        top = rel.parts[0] if rel.parts else "."
        counter[top] += 1
    return dict(counter.most_common())


def build_report(root: Path, max_files: int) -> Dict[str, object]:
    files = list(iter_files(root, max_files=max_files))
    report = {
        "repository_root": str(root.resolve()),
        "file_count_scanned": len(files),
        "top_level_summary": summarize_directories(files, root),
        "languages": detect_languages(files),
        "manifests_and_configs": find_manifests(files, root),
        "likely_entrypoints": find_entrypoints(files, root),
        "test_surfaces": find_test_surfaces(files, root),
        "secret_and_config_surfaces": find_secret_surfaces(files, root),
        "model_provider_keyword_hits": grep_keywords(files, root, MODEL_KEYWORDS),
        "database_keyword_hits": grep_keywords(files, root, DB_MARKERS),
        "ci_keyword_hits": grep_keywords(files, root, ["github/workflows", "gitlab", "jenkins", "pipeline", "pre-commit", "eslint", "pytest", "vitest", "jest", "mypy", "ruff"]),
        "sample_files": [relative(p, root) for p in files[:250]],
    }
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description="Probe a repository for Diagnostic Quartet generation.")
    parser.add_argument("root", help="Path to repository root")
    parser.add_argument("--max-files", type=int, default=5000, help="Maximum number of files to scan")
    parser.add_argument("--output", type=str, default="", help="Optional JSON output file path")
    args = parser.parse_args()

    root = Path(args.root)
    if not root.exists() or not root.is_dir():
        print(json.dumps({"error": f"Invalid repository root: {root}"}, indent=2))
        return 2

    report = build_report(root=root, max_files=args.max_files)
    rendered = json.dumps(report, indent=2)

    if args.output:
        out_path = Path(args.output)
        out_path.write_text(rendered, encoding="utf-8")
    else:
        print(rendered)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
