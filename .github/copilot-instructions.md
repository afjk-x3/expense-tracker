# Superpowers Workflow

For software development tasks in this workspace, follow the Superpowers methodology from https://github.com/obra/superpowers:

- Before implementation, clarify the intended behavior and constraints. For non-trivial work, present a concise design in sections and wait for approval before coding.
- After design approval, write an implementation plan with small, verifiable tasks. Store design documents in `docs/superpowers/specs/` and plans in `docs/superpowers/plans/`.
- Use test-driven development where a focused test harness exists: RED, GREEN, REFACTOR. Prefer the smallest implementation that satisfies the requirement.
- Debug systematically from evidence: reproduce the issue, identify the controlling code path, form a falsifiable hypothesis, make the smallest fix, and verify it with an executable check.
- Review completed work for requirement compliance, regressions, maintainability, and missing tests before declaring it done.
- Verify behavior before claiming completion. Report commands run and any remaining test gaps.
- Keep changes focused, avoid speculative features, and preserve unrelated user changes.
