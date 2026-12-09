#!/usr/bin/env bash
# scan-secrets.sh — the CI-side secret scan (SECRET-SCANNING.md §2).
#
# Usage: scripts/scan-secrets.sh <git-range>
#
# Two scans, because they answer two different questions:
#   1. the COMMITS in <git-range> — what the change introduced;
#   2. the WORKING TREE — what would actually be built and deployed. A secret
#      that a merge commit introduced in its conflict resolution is in the tree
#      but in no commit's patch, so the diff scan alone cannot see it.
#
# The range is chosen by the caller, because "what to scan" is event-specific
# (SECRET-SCANNING.md §2.2 and §2.3):
#   pull_request -> the commits the PR introduces (base.sha..head.sha);
#   push        -> every commit reachable from the pushed ref (<sha>).
#
# Exits non-zero on any finding, so the calling job fails.
set -uo pipefail

range="${1:?usage: scan-secrets.sh <git-range>}"

export PATH="$HOME/.local/bin:$PATH"
if ! command -v gitleaks >/dev/null 2>&1; then
  echo "scan-secrets.sh: gitleaks is not on PATH; run scripts/install-gitleaks.sh first" >&2
  exit 1
fi

cd "$(git rev-parse --show-toplevel)" || exit 1

# The repo's own ruleset and allowlist. Without this file the scan would run
# with gitleaks' DEFAULT rules and quietly disagree with the allowlist the
# pre-commit layer enforces — fail loudly instead.
if [ ! -f .gitleaks.toml ]; then
  echo "scan-secrets.sh: .gitleaks.toml is missing at the repo root" >&2
  exit 1
fi

# --redact: a finding prints its location and rule, never its value, so a leak
# does not end up in the job log the scan is meant to protect.
gitleaks git . --config .gitleaks.toml --redact --no-banner --exit-code 1 \
  --log-opts="$range" || exit 1

gitleaks dir . --config .gitleaks.toml --redact --no-banner --exit-code 1 || exit 1
