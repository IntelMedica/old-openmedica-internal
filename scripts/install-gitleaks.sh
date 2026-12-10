#!/usr/bin/env bash
# Install a pinned, checksum-verified `gitleaks` into $HOME/.local/bin (and onto
# $GITHUB_PATH when running in Actions).
#
# WHY NOT gitleaks/gitleaks-action@v2 / @v3. The action requires a PAID licence
# key for organisation-owned repositories. Measured 2026-11-23T02:42:43Z on
# IntelMedica/rn-scribe-website, run 45101747121, job "Gitleaks — detect
# secrets":
#
#   [IntelMedica] is an organization. License key is required.
#   ##[error]🛑 missing gitleaks license. Go grab one at gitleaks.io and store
#   it as a GitHub Secret named GITLEAKS_LICENSE.
#
# The action failed BEFORE it scanned anything, so both required secret-scan
# checks were red on every PR and every push to main/dev — a gate that never
# ran. The CLI does the same scan with no licence.
#
# WHAT IS LOST by dropping the action: it posted a summary comment on the PR.
# The gate is the job's exit status, not the comment, and a failing check is
# visible on the PR without one. Nothing else the action did is used here.
#
# Same shape as scripts/install-gitleaks.sh in gitjfmd/K8-main-boss, plus the
# darwin/arm64 and linux/arm64 assets so this repo's laptops and any arm64
# runner are covered by the same checksum-verified install. Idempotent.
set -euo pipefail

GITLEAKS_VERSION="${GITLEAKS_VERSION:-8.30.1}"
# sha256 of each release tarball, from the release's own
# gitleaks_${GITLEAKS_VERSION}_checksums.txt (verified 2026-11-23 against that
# file). Bump both together or this fails loudly at the checksum step, which is
# the intended behaviour.
case "$(uname -s)/$(uname -m)" in
  Linux/x86_64)  asset="linux_x64";    sha256="551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb" ;;
  Linux/aarch64|Linux/arm64) asset="linux_arm64"; sha256="e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080" ;;
  Darwin/arm64)  asset="darwin_arm64"; sha256="b40ab0ae55c505963e365f271a8d3846efbc170aa17f2607f13df610a9aeb6a5" ;;
  Darwin/x86_64) asset="darwin_x64";   sha256="dfe101a4db2255fc85120ac7f3d25e4342c3c20cf749f2c20a18081af1952709" ;;
  *) echo "install-gitleaks.sh: unsupported platform $(uname -s)/$(uname -m)." >&2; exit 1 ;;
esac

# $HOME/.local/bin, NOT /usr/local/bin: the stock actions-runner image runs as a
# non-root user and / is not writable.
install_dir="$HOME/.local/bin"
target="$install_dir/gitleaks"

# Register the directory with the runner FIRST, so every later step in this job
# finds gitleaks on PATH no matter which branch of the install below is taken.
if [ -n "${GITHUB_PATH:-}" ]; then
  echo "$install_dir" >> "$GITHUB_PATH"
fi

# Already the pinned version where the callers look for it: nothing to do.
if [ -x "$target" ] && "$target" version 2>/dev/null | grep -q "$GITLEAKS_VERSION"; then
  echo "gitleaks $GITLEAKS_VERSION already installed at $target"
  exit 0
fi

if command -v gitleaks >/dev/null 2>&1 && gitleaks version 2>/dev/null | grep -q "$GITLEAKS_VERSION"; then
  # The pinned build is already on PATH (the ARC runner image bakes 8.30.1; a
  # laptop may have brew's). Copy it into place — no download, no network.
  install -d "$install_dir"
  install -m 0755 "$(command -v gitleaks)" "$target"
  echo "gitleaks $GITLEAKS_VERSION already on PATH; installed it at $target"
else
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  cd "$tmp"
  curl -sSL --retry 5 --retry-all-errors --retry-delay 5 --connect-timeout 15 -o gitleaks.tgz \
    "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_${asset}.tar.gz"
  # macOS ships shasum, not sha256sum; both verify the same digest format.
  if command -v sha256sum >/dev/null 2>&1; then
    echo "${sha256}  gitleaks.tgz" | sha256sum -c -
  else
    echo "${sha256}  gitleaks.tgz" | shasum -a 256 -c -
  fi
  tar xzf gitleaks.tgz gitleaks
  install -d "$install_dir"
  install -m 0755 ./gitleaks "$target"
fi

export PATH="$install_dir:$PATH"
gitleaks version
