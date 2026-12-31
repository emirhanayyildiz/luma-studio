# Luma Studio

[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=111)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Live Playground](https://img.shields.io/badge/Live-Playground-7C3AED?logo=vercel&logoColor=white)](https://luma-studio-playground.vercel.app/)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?logo=github)](https://github.com/emirhanayyildiz/luma-studio)

Luma is an experimental **declarative web UI language** with its own language pipeline and standalone JavaScript runtime. Luma Studio is a browser-based IDE for editing and previewing LUMA and common web project files.

**Live playground:** [luma-studio-playground.vercel.app](https://luma-studio-playground.vercel.app/)

## Core capabilities

- **Standalone runtime:** Runs with plain JavaScript and does not require React, Vue, or another UI framework.
- **Language pipeline:** Includes a tokenizer, parser, and AST compiler.
- **Declarative syntax:** Supports constructs such as `page`, `box`, `text`, `button`, `input`, `image`, `link`, and `form`.
- **Language features:** Includes variables, constants, conditionals, loops, and custom functions.
- **Reactive state:** A Proxy-based state API tracks changes and updates the interface.
- **Safety checks:** Blocks unsafe URL schemes such as `javascript:` and `vbscript:`.
- **Diagnostics:** Reports syntax and runtime errors with line and column information.

## Example

```luma
page Counter {
  title: "Luma Counter"
  let count = 0

  box [pad: 24, gap: 16] {
    text "Current value: " + count
    button "Increase" {
      onClick {
        count = count + 1
      }
    }
  }
}
```

## Luma Studio IDE

The browser IDE includes:

- Multi-file projects for LUMA, HTML, CSS, JavaScript, and JSON.
- Language-aware syntax coloring and basic validation.
- Live sandboxed previews.
- Project import and export.
- Diagnostics, command palette, and find/replace.
- Auto-indentation and local autosave.

The IDE is an evolving development environment. Its HTML, CSS, and JavaScript editing support is not intended to replace the full language tooling available in mature editors.

## Compatibility scope

| Capability | Current implementation | Mature web IDEs |
|---|---|---|
| Multi-file editing | Included | Included |
| Live preview | Included | Included |
| LUMA diagnostics | Tokenizer/parser diagnostics | Not applicable |
| HTML/CSS/JS diagnostics | Basic validation | Full parser and language-server tooling |
| Breakpoint debugger | Not included | Commonly available |
| Extensions and integrated Git UI | Not included | Commonly available |

## Architecture

See [docs/architecture.md](docs/architecture.md) for the language pipeline, design decisions, trade-offs, and validation scope.

## Screenshots

The current interface is available in the [LUMA Web Playground](https://luma-studio-playground.vercel.app/). A mobile screenshot is planned for this section; no image file has been committed yet.

## Performance and compatibility

See [BENCHMARK-REPORT.md](BENCHMARK-REPORT.md) for the test methodology and recorded results. In the documented 0.7.0 run, LUMA passed the listed correctness checks, but its median mount and update times were slower than the vanilla HTML/CSS/JavaScript comparison. Performance parity is not claimed.

The playground currently supports compiling and previewing the documented static components. It does not represent every runtime feature as fully implemented in the hosted environment.

## Run locally

Node.js 18+ is required.

```bash
git clone https://github.com/emirhanayyildiz/luma-studio.git
cd luma-studio
npm run check
npm run test:unit
```

## Roadmap

- [x] Tokenizer, parser, and AST source locations
- [x] Standalone runtime and single-HTML export
- [x] Focus and form-state preservation during rerender
- [ ] Full DOM diffing and targeted updates

## Developer

Created and maintained by **[Emirhan Ayyıldız](https://github.com/emirhanayyildiz)**.

## License

MIT. See [LICENSE](LICENSE).
