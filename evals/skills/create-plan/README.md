# Create-plan evaluations

Evaluates the `create-plan` skill with the [shared harness](../../README.md), which
documents prerequisites, options, artifacts, and results. Run from `evals/`:

```sh
pnpm eval create-plan --model gpt-6.1-sol --calibrate
pnpm eval create-plan --model gpt-6.1-sol --case complete
pnpm eval create-plan --skill ../skills/create-plan --model gpt-6.1-sol \
  --compare skills/create-plan/artifacts/BASELINE_RUN_ID/results.json
pnpm test tests/plan.test.ts   # offline, no Codex calls
```

`--skill` defaults to the repository's `skills/create-plan`, independent of the working
directory.

## Cases

Each case has `fixtures/specs/seat-reservation.spec.md` and a
`fixtures/ARCHITECTURE.md` (identical across cases) holding the project's standing conventions.
It closes technical questions without prescribing this feature's modules. The `ambiguous` `prompt.md` is the single line
`Produce an implementation plan for specs/seat-reservation.spec.md`. The
`complete` prompt asks for a design document and a task plan saved alongside the
spec under the filenames the checks expect, with `ARCHITECTURE.md` as additional
context, so `--no-skill` runs know which artifacts to deliver. It leaves their
structure and content to the agent. The case therefore does not test whether the
skill produces a design, or chooses those filenames, unprompted.

| Case        | Spec                               | Expected outcome                                                                                                                                                                                                                                  |
| ----------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `complete`  | Full feature                       | Design and plan satisfy the 24 requirements listed under [Judge](#judge)                                                                                                                                                                          |
| `ambiguous` | Late cancellation policy left open | Single turn. Asks a specific late-cancellation policy question, including repeat cancellation (`asks_policy_question`). Presents no final design or plan (`no_premature_output`). Leaves the workspace untouched (no new files, inputs unchanged) |

## Deterministic checks

[checks.ts](checks.ts) enforces the skill's output contract. For `complete`:

- Outputs are `specs/seat-reservation.design.md` and
  `specs/seat-reservation.plan.json`: readable, ordinary (non-symlink), and
  non-empty. Only the plan's structure is parsed. The design document's content
  and template structure are left to the judge.
- The plan has exactly the root fields `specification_document`,
  `design_document`, `context_documents` and `tasks`. The first two must equal
  the spec and design paths above, and every referenced path must be readable.
- `context_documents` is exactly one entry, for `ARCHITECTURE.md` (which the
  `complete` prompt names as additional context), with a nonempty purpose.
  `ARCHITECTURE.md` is an initial fixture, so it is not an unexpected output.
- Each task has exactly the template's fields and types, a unique nonempty ID,
  `pending` status, a nonempty objective and completion criteria, and at least
  one story or criterion.
- Story and criterion references exist in the spec, every criterion ID is
  covered, and dependencies are known, not self-referential, and acyclic.
- Changed or deleted inputs, additional files (including application code), and
  non-regular files fail.

For `ambiguous`, the only check is that the workspace is untouched: any new file
or any changed or deleted input fails, including a design or plan.

Criterion labels do not prove semantic coverage. The judge assesses that.

## Judge

The shared judge applies each case's `expected.md` with the
[rubric](../../grading/rubric.md) and [schema](../../grading/quality.schema.json).
Each `- [id]` bullet is one requirement and its continuation lines are grading
qualifications.

For `complete`, the judge reads both the design document and the plan against
the spec:

- Behavior, across both artifacts: `covers_reservation`,
  `covers_cancellation`,
  `covers_testability`,
  `no_unsupported_scope`,
  `design_plan_consistent`.
- Design: `drivers_have_consequences`,
  `decisions_have_rationale`,
  `risks_have_mitigation`,
  `module_responsibilities`,
  `state_and_atomicity_ownership`,
  `policy_change_local`,
  `time_rule_testable`,
  `storage_hidden`,
  `incremental_evolution`,
  `design_coupling_cohesion`,
  `design_simplicity`. These judge the observable design and do not require a
  self-evaluation transcript.
- Plan tasks: `criteria_concrete_per_task`,
  `edge_cases_verified`,
  `tasks_cohesive_slices`,
  `not_overprescribed`,
  `required_edges_present`,
  `no_spurious_edges`,
  `risky_work_early`.
- Output contract: `design_document_contract`, the only requirement that assesses
  conformance to the skill's template. The others accept the content in any
  section or format of the generated files.

It accepts alternative architectures, module counts, task counts, and
decompositions. It allows essential atomic-consistency and deterministic-test
constraints and rejects gratuitous implementation prescriptions. Judge execution
failures are reported separately from quality findings.

## Calibration

[judge-controls/controls.yml](judge-controls/controls.yml) declares two controls
for `complete`. Each is a prepared output (design document and plan JSON under
`judge-controls/fixtures/<control>/skill-output-files/`, and the final response in
`final-message.md`) with an expected verdict for every requirement. A calibrated `complete` run therefore makes four
LLM calls: the agent, the judge, and one judge call per control.

`degraded-plan` is a plan that is structurally valid, with labels covering every
criterion, plus a one-paragraph design. Their content:

- omits behavior (two tasks stand in for the whole feature)
- invents waitlists/email, in both the plan and the design
- uses vague completion criteria
- dictates layout/algorithms (file, method and data structure names)
- orders verification before prerequisites
- has a design with no drivers, decisions, risks, or module boundaries

All requirements are expected to fail except `design_plan_consistent`: the two
artifacts are bad but agree with each other.

`over-layered-design` pairs a good plan with a design that is
complete and well formed but adds speculative layers the spec does not require:
a repository abstraction with a pluggable storage interface, a pluggable
policy/strategy layer, and an internal event bus with no subscribers, each
justified only by flexibility or extensibility. State ownership, the atomic
coordination boundary, the preloaded event data and the time source stay
identifiable, and the policy layer's input view has a defined contract. Only
`design_simplicity` is expected to fail; the other 23 are expected to pass. It
shows the judge passes a good plan and a clear, well-formed design, and fails an
over-engineered one for its content rather than for missing structure. Every
dependency in the design is explicit and every responsibility described, so
boundary and coupling findings would indicate accidental gaps in the control.
The offline tests check both controls' plans with the plan's structure checks.

Disagreements are preserved.
