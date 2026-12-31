# LUMA architecture notes

Status: descriptive overview of the current design, not a claim of production readiness.

## Pipeline

```text
LUMA source
   |
Tokenizer
   |
Parser + source locations
   |
Abstract syntax tree
   |
Compiler / runtime
   |
DOM interface
```

The tokenizer and parser separate syntax recognition from execution. Source locations are retained so diagnostics can report where a problem occurred. The standalone JavaScript runtime avoids requiring a host UI framework.

## Key decisions

### ADR-001: Keep the runtime framework-independent

**Decision:** Execute LUMA through a standalone JavaScript runtime.

**Reason:** The language should be usable without requiring React, Vue, or another framework.

**Trade-off:** LUMA must own more of the rendering, state, and event integration work that established frameworks already provide.

### ADR-002: Separate parsing from runtime behavior

**Decision:** Use a tokenizer, parser, and AST-based pipeline.

**Reason:** Syntax validation and runtime behavior can be tested separately, and source locations can be carried into diagnostics.

**Trade-off:** The pipeline introduces more implementation and maintenance work than directly interpreting ad-hoc strings.

### ADR-003: Prefer targeted DOM updates

**Decision:** The runtime is being developed toward incremental DOM reconciliation.

**Reason:** Recreating the full interface on every state update can lose element identity and user interaction state.

**Trade-off:** Reconciliation is more complex; identity, ordering, event listener retention, and repeated components need regression coverage.

## Validation

The GitHub Actions workflow runs on pushes and pull requests. It installs dependencies, installs Chromium, runs the test suite, runs the benchmark command, and executes the project check script.

No test-coverage percentage is stated here because a verified coverage report was not available when this document was written. Benchmark results should be read together with the methodology in [BENCHMARK-REPORT.md](../BENCHMARK-REPORT.md).

## Known limitations

- LUMA is experimental and should not be described as a standards-complete replacement for HTML, CSS, or JavaScript.
- The IDE's HTML/CSS/JavaScript tooling is more limited than mature editors.
- Performance parity with vanilla web technologies is not claimed.
- A complete extension ecosystem and mature debugging experience are not currently claimed.
