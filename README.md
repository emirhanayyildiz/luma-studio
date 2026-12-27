# ✨ Luma Studio (`v0.7.0`)

[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=111)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![Live Playground](https://img.shields.io/badge/Live-Playground-7C3AED?logo=vercel&logoColor=white)](https://luma-studio-playground.vercel.app/) [![Repository](https://img.shields.io/badge/GitHub-Repository-181717?logo=github)](https://github.com/emirhanayyildiz/luma-studio)

**Luma**, sıfır dış bağımlılıkla geliştirilmiş, bildirimsel sözdizimine sahip bir **Web UI programlama dili** ve bağımsız çalışma zamanı motorudur.

**Live demo:** [Luma Studio Playground](https://luma-studio-playground.vercel.app/)

## Key features

- **Zero dependencies:** Runs with plain JavaScript without requiring React, Vue, or another UI framework.
- **Language engine:** Includes its own tokenizer, parser, and AST compiler.
- **Language constructs:** Supports `page`, `box`, `text`, `button`, `input`, `image`, `link`, `form`, `let`/`const`, conditionals, loops, and custom functions.
- **Reactive state:** A Proxy-based state API tracks changes and updates the UI.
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

## Luma Studio IDE 0.7.0

The browser IDE now includes a project explorer, multi-file tabs, syntax-colored LUMA source overlay, live isolated preview, diagnostics, command palette, find/replace, auto-indentation, local autosave, and full-project import/export. It remains a lightweight browser IDE rather than a full replacement for VS Code or browser DevTools.

### Compatibility snapshot

| Capability | LUMA Studio 0.7.0 | Mature HTML/CSS/JS IDEs |
|---|---|---|
| LUMA syntax coloring | Included | Language-specific tooling |
| Multi-file editing | Included | Included |
| Live preview | Included | Included |
| Find/replace and command palette | Included | Included |
| Syntax diagnostics | Basic parser diagnostics | Rich language servers |
| HTML/CSS/JS editing | Export target, not full native editor modes | Full language support |
| Breakpoint debugger | Not included | Commonly included |
| Extensions and Git UI | Not included | Commonly included |

## Performance benchmark

The current automated Chromium benchmark is documented in [BENCHMARK-REPORT.md](BENCHMARK-REPORT.md). In the 0.7.0 run, LUMA's median mount was 0.60 ms versus 0.20 ms for vanilla HTML/CSS/JS; median update time was 0.415 ms versus 0.070 ms. The correctness checks passed, but the runtime still needs optimization before claiming performance parity.

## Web playground

Try the supported Luma syntax in the browser:

**[Open Luma Studio Playground](https://luma-studio-playground.vercel.app/)**

The playground currently compiles and previews the supported static components. Full event-handler execution and every runtime feature are not represented as complete in the playground.

## Setup and tests

Node.js 18+ is required:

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
- [ ] Full DOM diff and targeted updates

## Developer

**Emirhan Ayyıldız** — Software developer focused on web technologies and language tooling.

## License

MIT. See [LICENSE](LICENSE).
