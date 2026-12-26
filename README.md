[![skills.sh](https://skills.sh/b/laskaridis/skills)](https://skills.sh/laskaridis/skills)

Opinionated skills for developers who want to steer coding agents to discover the domain, produce tighter specs, generate more executable task plans, write verifiable code, and independently verify the results.

## Philosophy of workflow design

These skills have been designed with the following workflow in mind: SPECIFY -> PLAN -> IMPLEMENT -> VERIFY.

**Human involvement:** The workflow assumes that humans are mostly involved during SPECIFY phase. During PLAN 
and VERIFY phasees human involvement should have a very narrow verification focus. IMPLEMENT is mostly AFK
with no human intervention, unless things go sour for the coding agent.

## Installation

Run these in the target project where you want the skills to be available:

```bash
# Install everything:
npx skills add laskaridis/skills

# Install specific skill:
npx skills add laskaridis/skills@<SKILL-NAME>
```

## Skills

| Skill | Purpose |
| --- | --- |
| [`create-spec`](skills/create-spec/SKILL.md) | Turn the current conversation context into a lean specification document. |
| [`verify-spec`](skills/verify-spec/SKILL.md) | Assess whether a spec is ready to be planned and implemented without further clarification. |
| [`ddd`](skills/ddd/SKILL.md) | Discover, validate and document domain language, business rules and bounded-context boundaries. |
| [`create-adr`](skills/create-adr/SKILL.md) | Capture an architecturally significant decision in an ADR file. |
| [`create-plan`](skills/create-plan/SKILL.md) | Break a specification into a list of tasks a coding agent can execute. |
| [`verify-plan`](skills/verify-plan/SKILL.md) | Assess whether a task plan is ready for autonomous coding agents without human steering. |
| [`tdd`](skills/tdd/SKILL.md) | Guide a coding agent through test-driven development of a change. |
| [`implement-task`](skills/implement-task/SKILL.md) | Implement and deliver a single coding task end to end. |
| [`implement-plan`](skills/implement-plan/SKILL.md) | Implement every pending task of a plan, one task at a time, keeping an audit trail of each task. |
| [`verify-code`](skills/verify-code/SKILL.md) | Independently verify an agent's output against user intent, architecture and project rules. |
| [`create-pr`](skills/create-pr/SKILL.md) | Open a merge request with evidence and ticket references once the work is verified. |
| [`retro`](skills/retro/SKILL.md) | Find gaps in the development process and agent harness, based on evidence from a delivered plan. |
| [`gh-review-pr`](skills/gh-review-pr/SKILL.md) | Review a GitHub pull request read-only and post the findings as inline comments. |
| [`doc-gardening`](skills/doc-gardening/SKILL.md) | Check that project documentation still matches the code, fixing what can be proven. |

## Recommended workflow

I usually use these skills when delivering non-trivial features:

1. Use a high-reasoning model to discuss the problem until the business process, scope, and tradeoffs are clear enough to start structured discovery.
2. Use `create-spec` to preserve the agreed product and technical context as a feature spec.
3. Use `ddd` to capture domain language following the linguistic boundaries imposed by the business model.
4. Use `create-plan` to break the spec into a task list plan.
5. Use `tdd` to implement each behavior in an AFK coding-loop, or `implement-task` to deliver a whole task end to end (explore, TDD, review, verify, PR), or `implement-plan` to deliver every task of a plan in one PR.
6. Use `verify-code` to independently verify each task.
7. Use `doc-gardening` to verify that the project's documentation still matches the code, either ad hoc or on a schedule.
8. Use `gh-review-pr` to get a thorough, read-only review of a pull request posted directly as inline GitHub comments.
9. Use `retro` after a plan is delivered to find gaps in your process and harness.

## Evaluations

The [evaluation harness and setup guide](evals/README.md), [create-plan suite](evals/skills/create-plan/README.md),
and [evaluation specifications](evals/specs/) live under `evals/`, along with all
Node.js package metadata, dependencies, and development tooling.
