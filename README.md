# ✨ Luma Studio (`v0.5.0`)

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

## Web playground

Try the supported Luma syntax in the browser:

**[Open Luma Studio Playground](https://luma-studio-playground.vercel.app/)**

The playground currently compiles and previews the supported static components. Full event-handler execution and every runtime feature are not represented as complete in the playground.

## Luma Studio IDE

The browser Studio includes a responsive three-panel development workspace:

- Project explorer and multiple `.luma` file tabs.
- Live syntax diagnostics with line/column errors.
- Sandboxed iframe preview.
- Basic code completion, paired brackets/quotes, indentation and formatting.
- Keyboard-driven command palette.
- Browser-local project persistence and standalone HTML export.
- Responsive desktop, tablet and mobile layouts.

| Shortcut | Action |
|---|---|
| `Ctrl + Enter` | Run in the embedded preview |
| `Ctrl + S` | Save project to browser storage |
| `Ctrl + Space` | Open code completion |
| `Ctrl + Shift + P` | Open command palette |
| `Tab` | Insert two spaces |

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
