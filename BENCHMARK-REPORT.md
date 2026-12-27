# LUMA vs Vanilla HTML/CSS/JavaScript — Benchmark Report

**Build:** Luma Studio 0.7.0  
**Date:** 2026-12-27  
**Runner:** GitHub Actions, Node.js 22, headless Chromium 161.0.8219.4  
**Method:** 3 warm-up rounds followed by 15 measured rounds; 100 DOM nodes per render; 20 updates per round. Reported values are medians.

## Results

| Metric | LUMA | Vanilla HTML/CSS/JS | Relative result |
|---|---:|---:|---:|
| Initial mount median | 0.600 ms | 0.200 ms | LUMA 3.0× slower |
| Per-update median | 0.415 ms | 0.070 ms | LUMA 5.93× slower |

## Correctness

Both implementations rendered 100 nodes and ended with the expected text, `Item 20`. The benchmark correctness assertions passed.

## Interpretation

The measured absolute times are small, but the relative gap is real. This benchmark does not prove that LUMA is faster or equivalent to native HTML/CSS/JavaScript. It indicates that the current LUMA runtime has additional work during initial mounting and especially repeated updates.

## Next optimization targets

1. Profile parser/evaluator and DOM reconciliation separately.
2. Reduce repeated expression evaluation and temporary object allocation.
3. Avoid unnecessary style/property writes when values have not changed.
4. Preserve keyed DOM nodes and update only affected components.
5. Add benchmark cases for larger trees, nested components, events, and mobile-class devices.
6. Re-run the same browser, node count, warm-up, and round count after each optimization.

## Limitations

This is a focused microbenchmark, not a full application benchmark. It measures one controlled rendering/update workload in headless Chromium. Results can differ on real phones, other browsers, complex layouts, network-dependent pages, and larger projects.
