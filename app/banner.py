"""The thin bar at the top of test copies: "UAT: test environment, 2 commits ahead of live". Never on the live site.
Worked out once, when the server starts."""
import subprocess

from .config import ROOT


def banner_text(env: str) -> str | None:
    if env == "production":
        return None
    for live in ("origin/main", "main"):
        try:
            out = subprocess.run(["git", "rev-list", "--count", f"{live}..HEAD"], cwd=ROOT, capture_output=True, text=True, timeout=5)
        except (OSError, subprocess.SubprocessError):
            break
        n = out.stdout.strip()
        if out.returncode == 0 and n.isdigit():
            return "UAT: test environment, same as live" if n == "0" else \
                f"UAT: test environment, {n} {'commit' if n == '1' else 'commits'} ahead of live"
    return "UAT: test environment"
