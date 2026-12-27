# ✨ Luma Studio (`v1.0.0`)

[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=111)](https://developer.mozilla.org/en-US/docs/Web/JavaScript) [![Live Playground](https://img.shields.io/badge/Live-Playground-7C3AED?logo=vercel&logoColor=white)](https://luma-studio-delta.vercel.app/) [![Repository](https://img.shields.io/badge/GitHub-Repository-181717?logo=github)](https://github.com/emirhanayyildiz/luma-studio)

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

## Luma Studio IDE 1.0.0

The browser IDE now supports multi-file LUMA, HTML, CSS, JavaScript, and JSON projects; per-language syntax coloring; live sandboxed previews; basic language-aware validation; project import/export; diagnostics; command palette; find/replace; auto-indentation; and local autosave. The LUMA runtime remains a focused UI language runtime, not a full JavaScript implementation or a replacement for VS Code.

### Compatibility snapshot

| Capability | LUMA Studio 0.7.0 | Mature HTML/CSS/JS IDEs |
|---|---|---|
| LUMA / HTML / CSS / JS syntax coloring | Included (lightweight overlay) | Full parser-based tooling |
| Multi-file editing | Included | Included |
| Live preview | Included | Included |
| Find/replace and command palette | Included | Included |
| Syntax diagnostics | LUMA parser + basic HTML/CSS/JS checks | Language servers and full linters |
| HTML/CSS/JS editing | Multi-file editing and preview | Full language support |
| Breakpoint debugger | Not included | Commonly included |
| Extensions and Git UI | Not included | Commonly included |

## Performance benchmark

The current semantic compatibility and performance tests are documented in [BENCHMARK-REPORT.md](BENCHMARK-REPORT.md). In the 0.7.0 run, LUMA's median mount was 0.60 ms versus 0.20 ms for vanilla HTML/CSS/JS; median update time was 0.415 ms versus 0.070 ms. The correctness checks passed, but the runtime still needs optimization before claiming performance parity.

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
