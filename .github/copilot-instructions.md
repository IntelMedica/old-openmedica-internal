# AGENTS.md — OpenMedica monorepo

Rules for AI agents working in this repository. This is the ONLY hand-edited
agent file; `QWEN.md`, `WARP.md`, `.clinerules/00-central-command-rules.md` and
`.github/copilot-instructions.md` are byte copies (sync with
`bash scripts/agents-md-guard.sh sync`). `CLAUDE.md` is excepted via
`.agents-md-guard-exceptions` and stays the generated project doc.

CANARY-GUARDRAILS-V1

## What this repo is
OpenMedica monorepo: `api/` (Python), `cli/` (Node), `mcp/`, `website/`,
`migrations/`, `tests/`. Public repo of the Open-Medica project.

## Branch model
- `main` = default. Open PRs into `main`; `dev` exists for legacy work.
- `agents-md-update-*` branches are the only ones allowed to touch agent files
  and guard control files (scripts/agents-md-guard.sh,
  .agents-md-guard-exceptions, .pre-commit-config.yaml,
  .github/workflows/agents-md-guard.yml).

## CI gates
- `Gitleaks — detect secrets` — .github/workflows/ci.yml + .gitleaks.toml
  (default ruleset PLUS db-connection-string / db-password-assignment rules:
  GitGuardian flagged committed database creds 2026-12-09; never commit a DSN
  or password literal again)
- `agents-md-guard` — .github/workflows/agents-md-guard.yml
- Also present: PR checks, pr-stamp, central-policy-sync.

## Rules
- Secrets are name-only: never print, commit or echo values. DB credentials go
  in env / .env (gitignored), Vault is canonical.
- Medical language: no "FDA cleared/approved", no "clinically validated".
- No Claude attribution in commits, PRs or committed files.
- Never push to `main` directly.
