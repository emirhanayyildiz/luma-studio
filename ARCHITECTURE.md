# Luma Studio — Architecture

## Scope

Luma Studio contains two related products: the browser-based editor and the standalone Luma language engine/runtime. The engine is implemented in plain JavaScript and is designed to run without a UI framework.

## Processing pipeline

```mermaid
flowchart TD
  A[Luma source] --> B[Lexer / tokenizer]
  B --> C[Parser]
  C --> D[AST]
  D --> E[Compiler]
  E --> F[Standalone runtime]
  F --> G[DOM output]
  H[Studio editor] --> A
  F --> I[Diagnostics]
  C --> I
```

## Main components

- `luma-runtime.js`: lexical analysis, parsing, source locations, compilation and standalone runtime behavior.
- `luma-engine.js`: engine-facing compilation API and language tooling.
- `studio-pro.js` / `studio-pro.css`: editor and Studio user interface.
- `index.html`: browser entry point.
- `tests/`: engine, runtime, browser smoke, editor integration and stress checks.

## Data flow

1. The editor supplies Luma source text.
2. The lexer converts source into tokens and reports malformed strings/comments or unsupported characters.
3. The parser creates page/component/statement structures and attaches source locations.
4. The compiler/runtime turns the parsed program into browser output.
5. Runtime diagnostics are surfaced with source position information where available.

## Design decisions and trade-offs

| Decision | Benefit | Trade-off |
| --- | --- | --- |
| Plain JavaScript engine | No framework dependency for generated output | More DOM/runtime behavior must be maintained by the project |
| Dedicated lexer and parser | Clear syntax errors and explicit language structure | Grammar changes require parser and regression-test updates |
| Standalone runtime | Generated pages need not ship the Studio editor | Runtime and editor compatibility must be tested together |
| Static Nginx container | Small, predictable hosting footprint for the browser Studio | Does not package Electron or Android/iOS native shells |

## Security considerations

- Treat user-authored Luma source as untrusted input.
- Keep URL validation in the runtime; unsafe schemes such as `javascript:` and `vbscript:` must remain blocked.
- Do not evaluate arbitrary generated source with unrestricted `eval` or `Function`.
- Keep dependencies and CI actions reviewed and pinned where practical.
- The static web container serves files only; it does not provide a server-side execution sandbox.

## Verification

Run on Node.js 18 or newer:

```bash
npm install
npm run check
npm test
npm run benchmark
```

The benchmark is comparative and should be interpreted on the same machine/runtime. This document describes the current repository structure; update it when compiler/runtime boundaries change.
