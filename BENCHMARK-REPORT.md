# LUMA Studio 1.0 — Functional compatibility and performance report

**Build:** Luma Studio 1.0.0  
**Runtime:** `luma-runtime.js` is the single source of truth for the lexer, parser and compiler.  
**IDE:** Multi-file LUMA, HTML, CSS, JavaScript and JSON editing with a lightweight syntax overlay, basic validation and isolated previews.

## Functional comparison

The automated browser suite in `tests/compatibility.test.cjs` compares a representative LUMA UI with a native JavaScript implementation. It covers:

- Object and array literals, property and index reads/writes
- User-defined functions and return values
- Conditional branches and repeat loops
- DOM node creation, IDs, classes and inline styles
- Click handlers and state changes
- Semantic DOM output before and after interaction

The browser IDE suite in `tests/studio-pro.test.cjs` checks multi-file HTML/CSS/JS projects and local stylesheet/script inlining in the preview.

**Important:** This is a focused compatibility suite, not proof that LUMA implements all JavaScript, browser APIs, CSS or HTML behavior. JavaScript module semantics, full async/await language semantics, a language server and step-through debugging are not implemented.

## Performance

The microbenchmark in `tests/compare-benchmark.cjs` measures a 100-node UI render and 20 state updates across 15 rounds after warm-up. It is supplementary to functional tests. The latest CI output should be used for current numbers; older 0.7.0 measurements are not presented as 1.0.0 results.

## Known gaps

1. Full parser-based HTML/CSS/JS language services and semantic completion.
2. Breakpoints, call stack, variable inspection and source maps.
3. Complete ECMAScript features, including module syntax and asynchronous language semantics.
4. Full browser DevTools integration.
5. Broad real-device mobile and accessibility test coverage.

## CI

Run `npm test`, `npm run benchmark` and `npm run check`. The GitHub Actions run is the source of truth for the tested commit and browser results.


## Historical validation notes

The following entries preserve earlier development runs and must not be interpreted as the current default-branch CI status:

- **LUMA 0.7.0 benchmark (Chromium, 15 rounds, 100 DOM elements):** initial creation was recorded at 0.60 ms for LUMA versus 0.20 ms for vanilla; update was 0.415 ms versus 0.070 ms. In that run, LUMA was approximately 3× slower for initial creation and 5.9× slower for updates.
- **LUMA 1.0 / Node.js 22 CI attempt:** dependency installation and Chromium installation completed, but the unit-test stage failed with `SyntaxError: Geçersiz sayı: 12` at `tests/engine.test.cjs:7` on Node.js v22.24.0. Comparison/editor checks did not run in that attempt.
- A follow-up fix commit (`69615f01994de66f5923eb52be982648be63dbc6`) added numeric/CSS-unit, array-index and unsafe JavaScript URL regression fixes/tests. The subsequent rerun was not confirmed as complete in the recorded history.

Do not present the 0.7.0 timing figures as 1.0.0 results, and do not mark the follow-up CI as passing without a successful run for the relevant commit.
