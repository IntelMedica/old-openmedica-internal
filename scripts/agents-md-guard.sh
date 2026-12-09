#!/usr/bin/env bash
# agents-md-guard.sh: AGENTS.md at the repo root is the ONLY hand-edited agent rules
# file. Every other agent file is derived from it (CEO decision 2026-11-18):
#   QWEN.md, WARP.md, .clinerules/00-central-command-rules.md,
#   .github/copilot-instructions.md, and GEMINI.md when present: byte copies.
#   CLAUDE.md: a byte copy of AGENTS.md as well (CEO 2026-11-20: dev CLAUDE = AGENTS
#   regardless), unless .agents-md-guard-exceptions lists it. The one-line stub is retired.
# A copy that is a symlink resolving to AGENTS.md is left as it is and passes.
# Only a branch named agents-md-update-* may change any of these files or the guard's
# own control files, and the reverse holds too: a branch carrying that prefix must
# change one of them. In CI the name is a signal, not authorization: a same-repo PR by an authorized actor is also required.
#
# Usage:
#   agents-md-guard.sh sync                 write every copy (CLAUDE.md included) from AGENTS.md
#   agents-md-guard.sh check [--canary]     fail naming each file out of line; --canary
#                                           also requires CANARY-GUARDRAILS-V1 in AGENTS.md
#   agents-md-guard.sh branch-gate <base>   gate agent and control files changed in
#                                           <base>...HEAD by branch, plus PR provenance in CI
#   agents-md-guard.sh retired-check        fail when a RETIRED CLAUDE.local.md is tracked again
#   agents-md-guard.sh selftest             run the cases in throwaway repos
# Runs against the git repo containing the current directory (sync and check also run in
# a directory that is not a git repo yet). Exit 0 = ok, 1 = fail.
set -uo pipefail

COPIES=(QWEN.md WARP.md .clinerules/00-central-command-rules.md .github/copilot-instructions.md)
CANARY='CANARY-GUARDRAILS-V1'
EXCEPTIONS=.agents-md-guard-exceptions
CONTROL_FILES=(scripts/agents-md-guard.sh "$EXCEPTIONS" .pre-commit-config.yaml .github/workflows/agents-md-guard.yml scripts/precommit-retired-claude-local.sh)
BRANCH_RE='^agents-md-update-'

# ---- retired CLAUDE.local.md: the non-resurrection invariant ----------------
# CLAUDE.local.md was RETIRED TWICE, and both retirements left a tracked file
# behind, so nothing stopped the content from coming back:
#   * 2026-11-21 (f69e4e665f, "chore: retire CLAUDE.local.md pointers") emptied
#     the repo-root CLAUDE.local.md down to a three-line stub and deleted the
#     scaffolder's emission of the file. The STUB is still tracked.
#   * 2026-12-02 (ee2275fe2c, PR #1077) moved the four per-company pointer
#     files policies-procedures/{aaa,intelmedica,jfmd,secsols}/CLAUDE.local.md
#     into <company>/retired/retire-2026-12-02-CLAUDE.local.md. Those ORIGINAL
#     paths are gone.
# MEASURED 2026-12-02: neither existing guard noticed a re-add. Re-adding
# policies-procedures/aaa/CLAUDE.local.md to a throwaway repo left
# check-retirement-note-sweep.sh at exit 0, and check-retired-files.sh at exit 1
# ONLY because the stub file had no retirement_record -- it never looks at the
# re-added path at all. So the class had no control; this is it.
#
# THE INVARIANT. Every tracked path whose name ends in CLAUDE.local.md is one of:
#   1. under a retired/ directory -- a retirement RECORD, not the original file;
#   2. the Obsidian vault scratch snapshot listed in RETIRED_LOCAL_ALLOWED;
#   3. the repo-root CLAUDE.local.md, and ONLY while its bytes are exactly the
#      retired stub below.
# Anything else is a resurrection and fails. The root stub is compared BYTE,
# not by name, because a bulk-copy salvage that restores the old 353-line body
# leaves the path looking exactly right and the content exactly wrong.
# ponytail: git plumbing + cmp. No new tool, no network, no registry.
# Upgrade path if this ever needs to cover other retired filenames: keep one
# case per filename in RETIRED_LOCAL_EXPECTED rather than adding a second script.
#
# The exact bytes of the retired stub (2026-11-21). Editing this constant is a
# CONTROL_FILES change, so it needs an agents-md-update-* branch and an
# authorized actor -- same gate as the guard script itself.
# shellcheck disable=SC2016  # the backticks are LITERAL prose in the retired file
RETIRED_LOCAL_EXPECTED='# Retired

Retired 2026-11-21. `AGENTS.md` is the authoritative home for these rules.
'
# Tracked CLAUDE.local.md paths that are NOT agent files and must stay allowed.
# One entry: an archived Obsidian vault scratch snapshot from 2026-09-06. It is
# a historical record of somebody's scratch directory, not a rules file.
RETIRED_LOCAL_ALLOWED=(
  'mac-obsidian/Projects/alerting-llm/landscape-research/scratch-backup-2026-09-06/CLAUDE.local.md'
)

say() { echo "agents-md-guard: $*"; }

copy_set() {  # the four copies, plus GEMINI.md when present
  printf '%s\n' "${COPIES[@]}"
  if [ -e GEMINI.md ] || [ -L GEMINI.md ]; then echo GEMINI.md; fi
}
links_to_agents() { [ -L "$1" ] && [ "$1" -ef AGENTS.md ]; }
claude_excepted() { grep -qE '^CLAUDE\.md([[:space:]]|$)' "$EXCEPTIONS" 2>/dev/null; }

to_root() {
  local r; r="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"  # pwd: a repo before git init
  cd "$r" || exit 1
  [ -f AGENTS.md ] || { say "FAIL AGENTS.md is missing at $r"; exit 1; }
}

sync() {
  local f rc=0
  to_root
  while IFS= read -r f; do
    links_to_agents "$f" && continue
    if [ -L "$f" ]; then say "FAIL $f is a symlink that does not resolve to AGENTS.md; not writing through it"; rc=1; continue; fi
    cmp -s AGENTS.md "$f" && continue
    mkdir -p "$(dirname "$f")" && cp AGENTS.md "$f" && say "synced $f" || rc=1
  done < <(copy_set)
  if ! claude_excepted && ! links_to_agents CLAUDE.md; then
    if [ -L CLAUDE.md ]; then say "FAIL CLAUDE.md is a symlink that does not resolve to AGENTS.md; not writing through it"; rc=1
    elif ! cmp -s AGENTS.md CLAUDE.md; then cp AGENTS.md CLAUDE.md && say "synced CLAUDE.md"; fi
  fi
  return "$rc"
}

check() {
  local f rc=0
  to_root
  if [ "${1:-}" = --canary ] && ! grep -qF "$CANARY" AGENTS.md; then say "FAIL AGENTS.md does not carry $CANARY"; rc=1; fi
  while IFS= read -r f; do
    links_to_agents "$f" && continue
    if [ ! -f "$f" ]; then say "FAIL $f is missing (run: bash scripts/agents-md-guard.sh sync)"; rc=1
    elif ! cmp -s AGENTS.md "$f"; then say "FAIL $f differs from AGENTS.md (run: bash scripts/agents-md-guard.sh sync)"; rc=1; fi
  done < <(copy_set)
  # Only CLAUDE.md may be excepted; any other entry would be a silent hole in the copy set.
  if [ -f "$EXCEPTIONS" ] && grep -vE '^[[:space:]]*(#|$)|^CLAUDE\.md([[:space:]]|$)' "$EXCEPTIONS" >/dev/null; then
    say "FAIL $EXCEPTIONS lists a file other than CLAUDE.md; only CLAUDE.md may be excepted"; rc=1
  fi
  if ! claude_excepted && ! links_to_agents CLAUDE.md; then
    if [ ! -f CLAUDE.md ]; then say "FAIL CLAUDE.md is missing (run: bash scripts/agents-md-guard.sh sync)"; rc=1
    elif ! cmp -s AGENTS.md CLAUDE.md; then say "FAIL CLAUDE.md differs from AGENTS.md (run: bash scripts/agents-md-guard.sh sync)"; rc=1; fi
  fi
  [ "$rc" -eq 0 ] && say "check OK"
  return "$rc"
}

branch_gate() {
  local base="${1:-}" changed branch actor allowed authorized required head base_sha merge_base
  local actors=()
  [ -n "$base" ] || { say "usage: branch-gate <base-ref>"; return 1; }
  to_root
  if [ "${GITHUB_ACTIONS:-}" = true ]; then
    for required in PR_HEAD_REPO PR_ACTOR ORIGIN_REPO BASE_SHA PR_HEAD_SHA; do
      if [ -z "${!required:-}" ]; then
        say "FAIL $required is unset in CI"
        return 1
      fi
    done
    head="$(git rev-parse HEAD)" || { say "FAIL could not resolve HEAD"; return 1; }
    if [ "$head" != "$PR_HEAD_SHA" ]; then
      say "FAIL HEAD '$head' does not equal PR_HEAD_SHA '$PR_HEAD_SHA'"
      return 1
    fi
    # Bind the base to the head. Resolve BASE_SHA once, then resolve the diff base to
    # the merge-base of that base and the head, and require that merge-base to be a
    # STRICT ancestor of the head. Without this the three-dot diff below can be made
    # vacuous: a caller that supplies BASE_SHA == PR_HEAD_SHA makes the diff empty and
    # the gate reports "no agent or control file changed" for a head whose tree does
    # change AGENTS.md. The merge-base is always an ancestor of the head, so the
    # strict-ancestor test is what separates a real base from the head itself.
    # shellcheck disable=SC2153  # BASE_SHA is an environment input, not a local
    base_sha="$(git rev-parse -q --verify "$BASE_SHA^{commit}")" \
      || { say "FAIL BASE_SHA '$BASE_SHA' is not a commit in this repository"; return 1; }
    merge_base="$(git merge-base "$base_sha" "$head")" \
      || { say "FAIL BASE_SHA '$base_sha' has no common ancestor with the PR head '$head'"; return 1; }
    if [ "$merge_base" = "$head" ]; then
      say "FAIL BASE_SHA '$base_sha' resolves to the PR head '$head'; there is no base to diff against"
      return 1
    fi
    if ! git merge-base --is-ancestor "$merge_base" "$head"; then
      say "FAIL the diff base '$merge_base' is not an ancestor of the PR head '$head'"
      return 1
    fi
    base="$merge_base"
  fi
  git rev-parse -q --verify "$base^{commit}" >/dev/null || { say "FAIL base ref '$base' not found"; return 1; }
  changed="$(git diff --name-only "$base...HEAD" -- AGENTS.md CLAUDE.md GEMINI.md "${COPIES[@]}" "${CONTROL_FILES[@]}")" \
    || { say "FAIL could not diff $base...HEAD"; return 1; }
  branch="${GITHUB_HEAD_REF:-$(git rev-parse --abbrev-ref HEAD)}"
  if [[ "$branch" =~ $BRANCH_RE ]]; then
    # reverse direction: the prefix must point at a real change to a gated file;
    # a misnamed branch fails the same as a wrongly named one (CEO 2026-12-06).
    [ -n "$changed" ] || { say "FAIL branch '$branch' claims agents-md-update- but no agent files changed; use fix/ or feat/ instead"; return 1; }
  elif [ -n "$changed" ]; then
    say "FAIL branch '$branch' changes agent or control files; only a branch named agents-md-update-* may:"
    printf '  %s\n' $changed
    return 1
  else
    say "branch-gate OK (no agent or control file changed vs $base)"
    return 0
  fi
  if [ "${GITHUB_ACTIONS:-}" = true ]; then
    if [ -z "${ORIGIN_REPO:-}" ] || [ "${PR_HEAD_REPO:-}" != "$ORIGIN_REPO" ]; then
      say "FAIL PR head repo '${PR_HEAD_REPO:-}' does not equal origin repo '${ORIGIN_REPO:-}'"
      return 1
    fi
    actor="${PR_ACTOR:-}"
    authorized=false
    IFS=',' read -r -a actors <<< "${AGENTS_MD_AUTHORIZED_ACTORS:-gitjfmd}"
    for allowed in "${actors[@]}"; do
      [ "$actor" = "$allowed" ] && { authorized=true; break; }
    done
    if [ "$authorized" != true ]; then
      say "FAIL PR actor '$actor' is not in AGENTS_MD_AUTHORIZED_ACTORS"
      return 1
    fi
    say "branch-gate OK ($branch, same-repo PR, authorized actor $actor)"
    return 0
  fi
  say "branch-gate OK ($branch follows the local naming convention; this is not authorization)"
  return 0
}

# The tracked-file list comes from the INDEX, not the working tree: a file that
# is only on disk is not a resurrection until it is committed, and a file staged
# for deletion must not be reported as still tracked.
retired_check() {
  local root f allowed rc=0
  root="$(git rev-parse --show-toplevel 2>/dev/null)" || {
    say "FAIL retired-check: not inside a git repository"; return 1; }
  cd "$root" || return 1
  while IFS= read -r f; do
    [ -n "$f" ] || continue
    # A retirement RECORD under retired/ is the history of the file, not the
    # file. Same rule check-retired-files.sh uses to pick its corpus.
    case "/$f/" in */retired/*) continue ;; esac
    allowed=false
    for a in "${RETIRED_LOCAL_ALLOWED[@]}"; do
      [ "$f" = "$a" ] && { allowed=true; break; }
    done
    if $allowed; then continue; fi
    if [ "$f" = "CLAUDE.local.md" ]; then
      # The repo-root stub is allowed ONLY while its bytes are exactly the
      # retired stub. A path that looks right with the old body back is the
      # whole failure mode, so compare content, not existence.
      if printf '%s' "$RETIRED_LOCAL_EXPECTED" | cmp -s - "$root/$f"; then
        continue
      fi
      say "FAIL RETIRED CLAUDE.local.md IS BACK: $f carries content other than the retired stub."
      say "     The file was retired 2026-11-21 (AGENTS.md is the authoritative home)."
      say "     Restore the stub, or delete the file -- do not restore the old rules body."
      rc=1
      continue
    fi
    say "FAIL RETIRED CLAUDE.local.md IS TRACKED AGAIN: $f"
    say "     CLAUDE.local.md was retired (2026-11-21 the root master, 2026-12-02 the four"
    say "     per-company pointers). Re-adding a retired path is the resurrection this"
    say "     guard exists to stop. Delete the file, or move it under a retired/ directory"
    say "     with a retirement_record."
    rc=1
  done < <(git ls-files -z -- '*CLAUDE.local.md' | tr '\0' '\n')
  [ "$rc" -eq 0 ] && say "retired-check OK (no retired CLAUDE.local.md is tracked)"
  return "$rc"
}

selftest() {
  local self t fails=0 f n=0
  self="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/$(basename "${BASH_SOURCE[0]}")"
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GITHUB_HEAD_REF GITHUB_ACTIONS
  unset ORIGIN_REPO PR_HEAD_REPO PR_ACTOR AGENTS_MD_AUTHORIZED_ACTORS BASE_SHA PR_HEAD_SHA
  t="$(mktemp -d)"; trap "rm -rf '$t' '$t-nogit'" EXIT
  cd "$t" && git init -q -b main . || return 1
  g() { git -c user.email=t@t -c user.name=t -c core.hooksPath=/dev/null "$@"; }
  run() { bash "$self" "$@" >/dev/null 2>&1; }
  run_ci() {
    local missing="${4:-}" head_sha="${5:-$(git rev-parse HEAD)}" base_sha="${6:-$(git rev-parse main)}"
    local overrides=()
    [ -n "$missing" ] && overrides+=("$missing=")
    env GITHUB_ACTIONS=true ORIGIN_REPO=gitjfmd/central-command \
      PR_HEAD_REPO="${1:-gitjfmd/central-command}" PR_ACTOR="${2:-gitjfmd}" \
      GITHUB_HEAD_REF="${3:-agents-md-update-ci}" \
      BASE_SHA="$base_sha" PR_HEAD_SHA="$head_sha" \
      "${overrides[@]}" bash "$self" branch-gate main >/dev/null 2>&1
  }
  expect() {  # want label cmd...
    local want="$1" label="$2"; shift 2
    "$@"; local got=$?
    if [ "$got" -eq "$want" ]; then echo "ok   $label"; else echo "FAIL $label (exit $got, want $want)"; fails=$((fails+1)); fi
  }
  printf '# rules\n%s\n' "$CANARY" > AGENTS.md
  run sync
  expect 0 "identical copies pass"            run check --canary
  printf 'drift\n' >> QWEN.md
  expect 1 "drifted copy fails"               run check
  run sync
  expect 0 "byte-copy CLAUDE.md passes"       run check
  printf '@AGENTS.md\nextra\n' > CLAUDE.md
  expect 1 "old stub content fails"           run check
  printf 'CLAUDE.md  hub\n' > "$EXCEPTIONS"
  expect 0 "excepted CLAUDE.md passes"        run check
  printf 'QWEN.md  no\n' >> "$EXCEPTIONS"
  expect 1 "exception other than CLAUDE.md fails" run check
  rm "$EXCEPTIONS"; run sync
  rm WARP.md && ln -s AGENTS.md WARP.md
  expect 0 "symlink to AGENTS.md passes"      run check
  printf '# rules\n' > AGENTS.md; run sync
  expect 1 "--canary fails without the canary" run check --canary
  for f in "${CONTROL_FILES[@]}"; do mkdir -p "$(dirname "$f")"; : >> "$f"; done
  g add -A && g commit -qm base
  g checkout -q -b agents-md-update-x && printf 'more\n' >> AGENTS.md && run sync && g commit -qam x
  expect 0 "gate passes on agents-md-update-x" run branch-gate main
  g checkout -q -b feature/x main && printf 'more\n' >> AGENTS.md && run sync && g commit -qam y
  expect 1 "gate fails on feature/x"          run branch-gate main
  for f in "${CONTROL_FILES[@]}"; do
    n=$((n+1))
    g checkout -q -b "feature/control-$n" main && printf 'control change\n' >> "$f" && g add "$f" && g commit -qm "control-$n"
    expect 1 "gate fails for $f on wrong branch" run branch-gate main
  done
  g checkout -q -b feature/y main && printf 'x\n' > other.txt && g add other.txt && g commit -qm z
  expect 0 "gate passes when no agent file changed" run branch-gate main
  g checkout -q -b agents-md-update-noop main && printf 'x\n' > noop.txt && g add noop.txt && g commit -qm noop
  expect 1 "gate fails on agents-md-update- with no agent file changed" run branch-gate main
  g checkout -q -b agents-md-update-ci main && printf 'ci\n' >> AGENTS.md && run sync && g commit -qam ci
  expect 1 "CI rejects wrong actor"            run_ci gitjfmd/central-command mallory
  expect 1 "CI rejects fork head repo"         run_ci fork/central-command gitjfmd
  expect 1 "CI still requires the branch signal" run_ci gitjfmd/central-command gitjfmd feature/ci
  for required in PR_HEAD_REPO PR_ACTOR ORIGIN_REPO BASE_SHA PR_HEAD_SHA; do
    expect 1 "CI rejects unset $required"      run_ci gitjfmd/central-command gitjfmd agents-md-update-ci "$required"
  done
  expect 1 "CI rejects head SHA mismatch"      run_ci gitjfmd/central-command gitjfmd agents-md-update-ci "" 0000000000000000000000000000000000000000
  expect 0 "CI accepts authorized same-repo actor" run_ci
  # The base must be bound to the head. A caller-chosen base that resolves to the head
  # itself makes the three-dot diff vacuous, so the gate would report "no agent or
  # control file changed" for a head whose tree does change AGENTS.md.
  ci_head="$(git rev-parse HEAD)"
  expect 1 "CI rejects base equal to the head" run_ci gitjfmd/central-command gitjfmd agents-md-update-ci "" "$ci_head" "$ci_head"
  expect 1 "CI rejects an unresolvable base SHA" \
    run_ci gitjfmd/central-command gitjfmd agents-md-update-ci "" "$ci_head" 0000000000000000000000000000000000000000
  # A base on a history with no common ancestor of the head has no merge-base: reject.
  g checkout -q --orphan orphan-ci && printf 'o\n' > orphan.txt && g add orphan.txt && g commit -qm orphan
  orphan_sha="$(git rev-parse HEAD)"
  g checkout -q agents-md-update-ci
  expect 1 "CI rejects a base with no common ancestor of the head" \
    run_ci gitjfmd/central-command gitjfmd agents-md-update-ci "" "$ci_head" "$orphan_sha"
  # The base branch advancing after the head branched off is the normal case: the event
  # base SHA is then NOT an ancestor of the head, and the gate must still work.
  g checkout -q -b advanced-base "$(git rev-parse main)" && printf 'adv\n' > advanced.txt && g add advanced.txt && g commit -qm adv
  advanced_sha="$(git rev-parse HEAD)"
  g checkout -q agents-md-update-ci
  expect 0 "CI accepts a base whose branch advanced past the head" \
    run_ci gitjfmd/central-command gitjfmd agents-md-update-ci "" "$ci_head" "$advanced_sha"
  mkdir "$t-nogit" && cd "$t-nogit" && printf '# rules\n' > AGENTS.md  # outside any repo
  expect 0 "sync works before git init"       run sync
  expect 0 "check passes before git init"     run check
  # ---- retired CLAUDE.local.md: the non-resurrection invariant --------------
  # A guard that only proves it can fail is a guard nobody can tell is wired to
  # anything, so BOTH directions are proven here: it fires on the resurrection
  # and it stays quiet on the clean tree.
  cd "$t" || exit 1
  expect 0 "retired-check passes on a clean tree" run retired-check
  # 1. the four per-company pointer paths, retired 2026-12-02
  mkdir -p policies-procedures/aaa
  printf 'pointer\n' > policies-procedures/aaa/CLAUDE.local.md
  g add -A && g commit -qm "resurrect per-company"
  expect 1 "retired-check fails on a re-added per-company CLAUDE.local.md" run retired-check
  g rm -q policies-procedures/aaa/CLAUDE.local.md && g commit -qm "remove again"
  expect 0 "retired-check passes again after the removal" run retired-check
  # 2. the repo-root stub: allowed by NAME, judged by CONTENT
  printf '%s' "$RETIRED_LOCAL_EXPECTED" > CLAUDE.local.md
  g add -A && g commit -qm "retired stub"
  expect 0 "retired-check allows the exact retired stub" run retired-check
  printf '# old rules\nlots of them\n' > CLAUDE.local.md
  g add -A && g commit -qm "resurrect the body"
  expect 1 "retired-check fails when the old body is back" run retired-check
  g checkout -q main -- CLAUDE.local.md 2>/dev/null || g rm -q CLAUDE.local.md
  g commit -qam "restore stub" 2>/dev/null || true
  # 3. a retirement RECORD under retired/ is history, not the file
  mkdir -p policies-procedures/intelmedica/retired
  printf 'record\n' > policies-procedures/intelmedica/retired/retire-2026-12-02-CLAUDE.local.md
  g add -A && g commit -qm "retirement record"
  expect 0 "retired-check allows a retirement record under retired/" run retired-check
  # 4. the vault scratch snapshot stays allowed
  mkdir -p mac-obsidian/Projects/alerting-llm/landscape-research/scratch-backup-2026-09-06
  printf 'scratch\n' > mac-obsidian/Projects/alerting-llm/landscape-research/scratch-backup-2026-09-06/CLAUDE.local.md
  g add -A && g commit -qm "vault scratch"
  expect 0 "retired-check allows the vault scratch snapshot" run retired-check
  [ "$fails" -eq 0 ] && { say "selftest OK"; return 0; }
  say "selftest FAIL ($fails)"; return 1
}

case "${1:-}" in
  sync)        sync ;;
  check)       check "${2:-}" ;;
  branch-gate) branch_gate "${2:-}" ;;
  retired-check) retired_check ;;
  selftest)    selftest ;;
  *) sed -n '2,19p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
