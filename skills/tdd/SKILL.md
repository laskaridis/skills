---
name: tdd
description: "Guide coding agents through test-driven development for code changes. Use when the user asks to code using TDD."
---

# TDD

Use this skill to write verifiable, clean production code.

## Core Principle

When writing production code start by writing a test that describes the intended behavior first, then implement the functionality to make the test pass.

## Workflow

1. **Create a list of ground-truth test scenarios.**

Before you write a single line of code, spawn a subagent to create a list of test scenarios. Instruct it to:

- First identify the expected behavior directly from the specifications and acceptance criteria.
- Identify edge cases and failure modes.
- Peruse the codebase as needed to itentify relevant code, including existing tests which may be affected by the changes.
- Then create a list of vertical test scenarios that exaustively cover the expected behavior and edge cases.
- Map each scenario to expectations directly from specifications, requirements and acceptance criteria provided by the user.
- Align the scenarios with existing architecture/design and established contracts.
- Test scenarios must be independent of the implementation. Name them after the behavior they enable, not implementation internals.
- Keep each test scenario focused on one behavior derived from the specification of the feature.
- Report back:
  * The list of identified test scenarios, referencing explicitly the specification requirement or acceptance criterion to which it maps.
  * List of any existing tests affected by this change. If none explicitly say so.

2. **Write a failing test for the next test scenario in the list.**

- Pick a single, highest priority test scenario to implement from that list.
- Write a failing test slice following closely the instructions in `references/testing-guidelines.md`. 
- Don't assume it fails, run the narrowest relevant test command and capture the failure. Make sure it demonstrates the missing behavior not an unrelated failure.

3. **Make the test pass.**

- Write the minimum code needed to make the test pass.
- Avoid broad rewrites, speculative abstractions, unrelated cleanup, or extra behavior not covered by the test.
- Don't assume it passes, verify by running the narrowest relevant test command.
- Follow the instructions in `references/coding-guidelines.md`.

4. **Repeat.**

- Continue to step 2 with the next test scenario, reassessing the scenario list if new requirements or edge cases emerge.
- Stop if there are no more test scenarios in the list.
- At completion, run the broader relevant test suite and investigate any failures before reporting success.

## Reporting

When summarizing your work, include:

- The list of identified test scenarios, including existing ones that have been affected.
- The tests added and the behavior it captured.
- The command used to observe red and green.
- The production change made to satisfy the test.
- Any broader verification run, or why broader verification was not possible.
- Evidence that the requested task has been implemented successfully and that works.
