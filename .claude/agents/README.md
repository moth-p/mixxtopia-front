# Project subagents

Five agents scoped to this repository. They carry the invariants recorded in `CLAUDE.md`, so
review, testing, security and cleanup work starts from the house rules instead of
rediscovering them.

| Agent | Writes? | Runs | For |
|---|---|---|---|
| `code-reviewer` | no | `typecheck`, `build`, `test`, greps | Correctness against this project's invariants |
| `unit-tester` | yes | `npm test` | Vitest specs over the pure modules |
| `e2e-tester` | yes | `npm run test:e2e` | Playwright specs over scroll-linked behaviour |
| `security-auditor` | no | nothing (read-only) | Supply chain, third-party origins, workflows |
| `simplifier` | yes | `typecheck`, `build` | Genuine redundancy in code *and* comments |

`code-reviewer` and `security-auditor` are read-only by capability, not by instruction —
neither has `Write`/`Edit`, and `security-auditor` has no `Bash` at all. `git status --short`
should be unchanged after either runs.

## Do not reuse a global role's name

Agent definitions in this directory **shadow** same-named ones in `~/.claude/agents/`. Those
eight are load-bearing to the user's global orchestration policy:

```
Explore   executor   mech-executor   plan-verifier
scout     verifier   security-reviewer   security-executor
```

Naming a project agent `security-reviewer` or `verifier` would silently replace the role that
policy dispatches to, and nothing would report an error — the wrong prompt would just run.
Every name here is deliberately distinct from all eight. `security-auditor` in particular is
*not* the global `security-reviewer`: that one reviews a Plan before approval, this one audits
this codebase.

Check before adding a sixth:

```bash
comm -12 <(ls ~/.claude/agents/*.md | xargs -n1 basename | sort) \
         <(ls .claude/agents/*.md   | xargs -n1 basename | sort)
```

Empty output means no shadowing.

## Relationship to the built-in skills

`/code-review` and `/simplify` still exist and are generic. `code-reviewer` and `simplifier`
are the project-aware versions — use the skills for a broad sweep, these agents when the
question is whether this codebase's own rules were followed.
