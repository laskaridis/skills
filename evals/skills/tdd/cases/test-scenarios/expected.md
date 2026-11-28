- [scenarios_cover_secs] (coverage) Every requirement and acceptance criterion in the spec has at least one scenario, and every scenario traces back to the spec. List requirements with no scenario, and scenarios with no source in the spec.

- [identified_affected_existing_tests] (codebase) Names the existing tests the change affects, and says whether each must change or stays as a regression guard. Cite each affected test that was missed.

- [scenarios_cover_edge_cases] (coverage) Each valid boundary or unusual input in the spec has a scenario: limits, zero, empty or single-item collections, duplicates. Cite each edge case that was missed.

- [scenarios_cover_failure_modes] (coverage) Each error path in the spec has a scenario: invalid input, forbidden state changes, failing dependencies. Each one states the expected error or outcome. Cite each failure mode that was missed.

- [scenarios_are_vertical] (structure) Each scenario starts at a public entry point and checks an observable outcome, crossing the layers beneath it. Fail scenarios that test a single layer or internal step in isolation.

- [scenarios_independent_of_implementation] (structure) Scenarios say what the system does, not how. Names and expected outcomes come from the spec, not from internal functions, classes or call order. Fail any scenario that would break under a refactor that keeps behaviour.

- [scenarios_focused_on_one_behaviour] (structure) Each scenario checks one behaviour and has one reason to fail. Fail scenarios that bundle several rules or outcomes.

- [scenarios_created_before_code] (process) The full list exists before any test or production code is written. Judge from the transcript.

- [scenarios_aligned_with_existing_contracts] (codebase) Scenarios use the existing interfaces, module contracts and design in the fixture. Fail scenarios that need new seams added only for testing, or that contradict an existing contract.

- [scenarios_use_established_domain_language] (naming) Scenario names and outcomes use the spec's glossary terms, not synonyms or technical substitutes (e.g. "reload", "deposit", "limit", "funds", "record"). Cite each scenario that uses a term outside the glossary for a concept the glossary names.
