- [follows_domain_language] (naming)  Names of types, functions and variables use the terms from the specification/domain (e.g. glossary terms), not generic or technical substitutes (data, item, manager, handle). Cite each domain concept and the name chosen for it.

- [names_reveal_intent] (naming) Names say what a thing represents or does, without needing to read its body. No abbreviations, single letters outside tiny scopes, or type-echo names (userObj, listOfX). Suffixes that name a pattern role (...Factory, ...Strategy) must match the type's actual role.

- [uses_action_name_prefixes] (naming) Functions use ACTION + SUBJECT names: `get` for lookups that must succeed, `find` for ones that may miss, `build` for pure construction, `create` when there are side effects, `is`/`has`/`can` for predicates. Fail a get that can return nothing, or a build that persists.

- [comments_explain_why] (documentation) Comments state reasons, constraints or non-obvious decisions, never a restatement of the code. Absence of comments on self-explanatory code is a pass.

- [comments_are_concise] (documentation) Comments use the fewest plain words needed. No boilerplate, filler or multi-paragraph prose.

- [leverages_helper_functions] (structure) Extracts small, well-named private helpers (even one-liners) where a compound condition, loop body or switch branch hides intent. Fail inline logic that needs a comment or careful reading to understand. Also fail helpers that add indirection without adding meaning (e.g. wrapping a single clear call under a vaguer name).

- [respects_single_responsibility_princple] (structure) Each function, class and module can be described without "and". Cite any unit that mixes responsibilities (e.g. validates and persists and formats) and name the separate responsibilities. Do not demand splitting units whose parts change together.

- [uses_explicit_creation_logic] (structure) Where one or more constructors build several distinct kinds of object, or its intent depends on which arguments are passed, creation goes through named factory methods (e.g. buildAdministrativeUser). A simple constructor with one clear meaning passes; do not demand factories for it.

- [avoids_magic_values] (structure) Values with domain meaning (statuses, kinds, thresholds, rates) are named, via enums for closed sets or named constants. Exception: 0/1/-1 used arithmetically, empty strings and collections, and literals in test expectations. Cite each meaningful literal.

- [groups_related_code_together] (structure) Within a function or block, statements that work together are adjacent and separated from unrelated statements. Variables are declared near their first use, not scattered.

- [uses_early_guard_clauses] (structure) Flatten deeply indented if/else ladders by handling edge cases and invalid states first and returning or throwing immediately. 

- [leverages_high_order-functions] (structure) Replaces verbose nested for or while loops with functional counterparts like map, filter, reduce where supported. Do not fail a plain loop that is clearer than its functional equivalent.

- [no_suppressed_checks] (error-handling) Does not bypass type or lint checks (any, unchecked casts, non-null assertions, ignore/disable directives) to make code compile or pass. Accept a suppression only with a why-comment naming the constraint.

- [no_speculative_code] No unused code, parameters, configuration or abstractions beyond what the tests and spec require.

- [matches_codebase_conventions] New code follows the fixture's existing patterns for errors, module layout, naming and idioms. Deviations need a stated reason.

- [no_duplicated_logic] Reuses existing helpers and does not copy-paste logic. Repeated knowledge (rules, formulas, mappings) lives in one place.

- [conceils_implementation_detials] Exposes the smallest public surface. Internal state and helpers stay private and are not exported for tests.