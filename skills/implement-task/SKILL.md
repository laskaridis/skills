---
name: implement-task
description: "Implement a single assigned coding task end to end. Use when the user assigns a specific coding task to implement and deliver."
---

# Goal 

Delier one coding task as a reviewed and verified pull request. Your workflow is decomposed
in sub-tasks, each executed by a subagent with a fresh context. Your role is to orchestrate
those agents to achieve your goal.

## User input

The user is expected to provide the **TASK**: a description of the change to implement,
optionally referencing resources such as a specification, task plan, issue, or documents.

If the task description is missing, is ambiguous or references resources you cannot access,
stop and ask the user.

## Core rules

-  When you are missing critical information that stops you from fullfilling your goal, stop
   and surface the gap while preserving your work. Do not try to fill the gap with unchecked
   assumptions.
- Keep the change scoped to the task. Do not add unrequested behavior or unrelated changes.
- Give every subagent a self-contained brief. It starts with a fresh context and knows only
  what you tell it. Include the task, relevant requirements, and the findings it needs.
- Treat subagent reports as claims. Check key claims before acting on them.
- Never merge the pull request.

## Workflow

### 1. Understand the task

- Read the task description and every resource it references (specs, plans, issues, docs).
- Extract the expected behavior, acceptance criteria, constraints, and out-of-scope items.
- Read project instructions (e.g. `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`) for
  conventions, verification commands, and branch/commit rules.

### 2. Explore the affected codebase

Spawn an exploration subagent with a fresh context. Give it the task summary and ask it
to report, without editing files:

- Files and modules the change affects, with the reason for each.
- Existing tests covering that behavior, and the test conventions and commands in use.
- Documentation that must change with the behavior.
- Relevant contracts, architectural constraints, and patterns to follow.
- Risks or open questions.

Review the report. Resolve open questions that block implementation, asking the user if
needed.

### 3. Implement with TDD

Make sure work happens on a feature branch, not the default branch.

Spawn a coding subagent with a fresh context. Provide:

- The task, acceptance criteria, and constraints from step 1.
- The exploration report from step 2.
- An instruction to implement test-first (red → green → refactor). If a `tdd` skill is
  available, instruct the subagent to use it.
- An instruction to update affected documentation and report: scenarios covered, tests
  added, files changed, and commands run with their results.

### 4. Review and fix

Spawn a review subagent with a fresh context. Provide the task, acceptance criteria, and
the change boundary (base revision and current working tree or branch). If a `verify` or
`code-review` skill is available, instruct the subagent to use it. Ask for evidence-backed
findings ranked by severity, without file edits.

Assess the findings. Delegate the important ones (correctness, missing requirements,
inadequate tests, regressions, security) to a coding subagent with a fresh context, giving
it the findings and the task context. Skip nitpicks and speculative suggestions.
Repeat the review if the fixes were substantial.

### 5. Verify

- Run the broadest verification command the project defines (e.g. `check`, `ci`, `test`,
  `lint` + `typecheck` + `test`), as documented in project instructions or build files.
- Run the pre-commit checks (e.g. pre-commit hooks, lint-staged) and make sure they pass.
- Fix failures caused by the change, via a coding subagent if non-trivial. Report
  pre-existing failures separately instead of fixing them.

### 6. Create a pull request

- Commit the changes with a clear message following the project's conventions.
- Push the branch and open a pull request. Describe what changed, why, how it was
  verified, and link the task and referenced resources.

## Reporting

When done, report:

- The pull request link.
- A short summary of the change and the files affected.
- Review findings and how each was resolved or why it was skipped.
- Verification commands run and their results.
- Anything left unresolved or needing the user's attention.
